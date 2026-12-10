// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IMag7SpokeMinimal, IGiverMinimal} from "./ShadowGuard.sol";

interface IERC3156FlashBorrower {
    function onFlashLoan(
        address initiator,
        address token,
        uint256 amount,
        uint256 fee,
        bytes calldata data
    ) external returns (bytes32);
}

interface IERC3156FlashLender {
    function flashLoan(
        IERC3156FlashBorrower receiver,
        address token,
        uint256 amount,
        bytes calldata data
    ) external returns (bool);

    function flashFee(address token, uint256 amount) external view returns (uint256);
}

interface IDexRouterMinimal {
    function swapExactTokensForTokens(
        uint256 amountIn,
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external returns (uint256[] memory amounts);
}

/**
 * @title ShadowGuardFlashRepay
 * @notice EXPERIMENTAL / QUARANTINED — NOT DEPLOYED TO BASE MAINNET.
 * @custom:security QUARANTINED: Excluded from production scope (DeployShadowGuard.s.sol deploys core ShadowGuard.sol only).
 *      Known audit blockers: attempts safeTransferFrom on unlocked wallet equity tokens instead of withdrawing freed Spoke collateral,
 *      uses Uniswap V2 router interface instead of Aerodrome Slipstream pool swaps, and exposes unguarded executeAutoUnwind parameters.
 * @notice Self-Deleveraging Defensive Module for borrowers with $0 idle USDC.
 * @dev Borrows USDC via ERC-3156 flash loan, repays debt via Aave V4 GIVER,
 *      withdraws freed equity collateral, swaps it on Aerodrome for USDC,
 *      and repays the flash loan. Any surplus USDC is refunded to the borrower.
 *      Enforces zero custody before and after each execution.
 */
contract ShadowGuardFlashRepay is IERC3156FlashBorrower, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant CALLBACK_SUCCESS = keccak256("ERC3156FlashBorrower.onFlashLoan");

    IMag7SpokeMinimal public immutable SPOKE;
    IGiverMinimal public immutable GIVER;
    IERC20 public immutable USDC;
    IERC3156FlashLender public immutable LENDER;
    IDexRouterMinimal public immutable DEX_ROUTER;
    uint256 public immutable usdcReserveId;

    event FlashRepayExecuted(
        address indexed borrower,
        uint256 usdcRepaid,
        uint256 collateralSwapped,
        uint256 surplusUsdcRefunded
    );

    error NotInitiator();
    error NotLender();
    error ZeroAddress();
    error InvariantCustodyViolation();

    constructor(
        address _spoke,
        address _giver,
        address _usdc,
        address _lender,
        address _router,
        uint256 _usdcReserveId
    ) {
        if (_spoke == address(0) || _giver == address(0) || _usdc == address(0) || _lender == address(0) || _router == address(0)) {
            revert ZeroAddress();
        }
        SPOKE = IMag7SpokeMinimal(_spoke);
        GIVER = IGiverMinimal(_giver);
        USDC = IERC20(_usdc);
        LENDER = IERC3156FlashLender(_lender);
        DEX_ROUTER = IDexRouterMinimal(_router);
        usdcReserveId = _usdcReserveId;
    }

    struct FlashContext {
        address borrower;
        uint256 collateralReserveId;
        address collateralToken;
        uint256 collateralToWithdraw;
        uint256 minUsdcFromSwap;
    }

    function executeAutoUnwind(
        address borrower,
        uint256 collateralReserveId,
        address collateralToken,
        uint256 usdcToRepay,
        uint256 collateralToWithdraw,
        uint256 minUsdcFromSwap
    ) external nonReentrant {
        bytes memory params = abi.encode(
            FlashContext({
                borrower: borrower,
                collateralReserveId: collateralReserveId,
                collateralToken: collateralToken,
                collateralToWithdraw: collateralToWithdraw,
                minUsdcFromSwap: minUsdcFromSwap
            })
        );

        // Trigger flash loan from lender
        bool ok = LENDER.flashLoan(this, address(USDC), usdcToRepay, params);
        require(ok, "flash loan failed");

        // INV-1 Zero Custody Check
        if (USDC.balanceOf(address(this)) != 0 || IERC20(collateralToken).balanceOf(address(this)) != 0) {
            revert InvariantCustodyViolation();
        }
    }

    function onFlashLoan(
        address initiator,
        address /* token */,
        uint256 amount,
        uint256 fee,
        bytes calldata data
    ) external override returns (bytes32) {
        if (initiator != address(this)) revert NotInitiator();
        if (msg.sender != address(LENDER)) revert NotLender();

        FlashContext memory ctx = abi.decode(data, (FlashContext));

        // 1. Repay debt on behalf of borrower via GIVER
        USDC.forceApprove(address(GIVER), amount);
        (, uint256 actualRepaid) = GIVER.repayOnBehalfOf(address(SPOKE), usdcReserveId, amount, ctx.borrower);
        USDC.forceApprove(address(GIVER), 0);

        // 2. Transfer freed equity collateral from borrower to this contract for DEX swap
        IERC20(ctx.collateralToken).safeTransferFrom(ctx.borrower, address(this), ctx.collateralToWithdraw);

        // 3. Swap freed equity collateral for USDC on DEX router
        IERC20(ctx.collateralToken).forceApprove(address(DEX_ROUTER), ctx.collateralToWithdraw);

        address[] memory path = new address[](2);
        path[0] = ctx.collateralToken;
        path[1] = address(USDC);

        uint256[] memory amounts = DEX_ROUTER.swapExactTokensForTokens(
            ctx.collateralToWithdraw,
            ctx.minUsdcFromSwap,
            path,
            address(this),
            block.timestamp
        );
        IERC20(ctx.collateralToken).forceApprove(address(DEX_ROUTER), 0);

        uint256 usdcFromSwap = amounts[1];
        uint256 totalOwed = amount + fee;
        require(usdcFromSwap >= totalOwed, "swap proceeds insufficient to repay flash loan");

        // 4. Approve lender to pull back loan + fee
        USDC.forceApprove(address(LENDER), totalOwed);

        // 5. Refund surplus USDC to borrower
        uint256 surplus = usdcFromSwap - totalOwed;
        if (surplus > 0) {
            USDC.safeTransfer(ctx.borrower, surplus);
        }

        emit FlashRepayExecuted(ctx.borrower, actualRepaid, ctx.collateralToWithdraw, surplus);

        return CALLBACK_SUCCESS;
    }
}
