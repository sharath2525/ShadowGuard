// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {
    ShadowGuardFlashRepay,
    IERC3156FlashBorrower,
    IERC3156FlashLender,
    IDexRouterMinimal
} from "../../src/ShadowGuardFlashRepay.sol";
import {MockUSDC, MockSpoke, MockGiver} from "./ShadowGuard.t.sol";

contract MockStockToken is ERC20 {
    constructor() ERC20("Apple Backed Token", "AAPLc") {}
    function decimals() public pure override returns (uint8) { return 8; }
    function mint(address to, uint256 amount) external { _mint(to, amount); }
}

contract MockFlashLender is IERC3156FlashLender {
    IERC20 public immutable token;
    uint256 public constant FEE_BPS = 5; // 0.05%

    constructor(address _token) {
        token = IERC20(_token);
    }

    function flashFee(address, uint256 amount) public pure override returns (uint256) {
        return (amount * FEE_BPS) / 10000;
    }

    function flashLoan(
        IERC3156FlashBorrower receiver,
        address token_,
        uint256 amount,
        bytes calldata data
    ) external override returns (bool) {
        require(token_ == address(token), "unsupported token");
        uint256 fee = flashFee(token_, amount);

        // Transfer loan to receiver
        token.transfer(address(receiver), amount);

        // Callback with msg.sender as initiator
        bytes32 res = receiver.onFlashLoan(msg.sender, token_, amount, fee, data);
        require(res == keccak256("ERC3156FlashBorrower.onFlashLoan"), "bad callback");

        // Pull back amount + fee
        token.transferFrom(address(receiver), address(this), amount + fee);
        return true;
    }
}

contract MockDexRouter is IDexRouterMinimal {
    IERC20 public usdc;

    constructor(address _usdc) {
        usdc = IERC20(_usdc);
    }

    function swapExactTokensForTokens(
        uint256 amountIn,
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256
    ) external override returns (uint256[] memory amounts) {
        // Pull collateral token from caller
        IERC20(path[0]).transferFrom(msg.sender, address(this), amountIn);

        // Simulate 1 AAPLc (1e8) = $350 USDC (350e6)
        // amountIn (8 dec) -> usdc (6 dec)
        uint256 usdcOut = (amountIn * 350e6) / 1e8;
        require(usdcOut >= amountOutMin, "slippage");

        usdc.transfer(to, usdcOut);

        amounts = new uint256[](2);
        amounts[0] = amountIn;
        amounts[1] = usdcOut;
    }
}

contract ShadowGuardFlashRepayTest is Test {
    MockUSDC usdc;
    MockStockToken aaplc;
    MockSpoke spoke;
    MockGiver giver;
    MockFlashLender lender;
    MockDexRouter router;
    ShadowGuardFlashRepay flashRepay;

    address borrower = address(0x1111);

    function setUp() public {
        usdc = new MockUSDC();
        aaplc = new MockStockToken();
        spoke = new MockSpoke(address(usdc));
        giver = new MockGiver(address(usdc));
        lender = new MockFlashLender(address(usdc));
        router = new MockDexRouter(address(usdc));

        spoke.setManagerActive(address(giver), true);
        giver.setSpokeRegistered(address(spoke), true);

        // Fund lender with 1,000,000 USDC and router with 500,000 USDC
        usdc.mint(address(lender), 1_000_000e6);
        usdc.mint(address(router), 500_000e6);

        flashRepay = new ShadowGuardFlashRepay(
            address(spoke),
            address(giver),
            address(usdc),
            address(lender),
            address(router),
            7 // usdcReserveId
        );
    }

    function test_AutoUnwind_ZeroUsdcBorrower_Success() public {
        // Setup: Borrower has 10,000 USDC debt on Spoke and $0 wallet USDC
        // Borrower has 10 AAPLc collateral ($3,500). Borrower approves flashRepay to pull freed collateral
        spoke.setPosition(borrower, 3500e18, 2500e6, 1);
        aaplc.mint(borrower, 2e8); // 2 AAPLc in wallet (~$700)

        // Borrower approves flashRepay to transfer 1 AAPLc to swap on DEX
        vm.prank(borrower);
        aaplc.approve(address(flashRepay), 1e8);

        uint256 debtBefore = spoke.usdcDebt(borrower);
        assertEq(debtBefore, 2500e6);
        assertEq(usdc.balanceOf(borrower), 0, "borrower must have 0 usdc");

        // Repay 300 USDC using 1 AAPLc ($350)
        uint256 usdcToRepay = 300e6;
        uint256 collateralToWithdraw = 1e8; // 1 AAPLc
        uint256 minUsdc = 340e6;

        flashRepay.executeAutoUnwind(
            borrower,
            0, // aaplc reserve id
            address(aaplc),
            usdcToRepay,
            collateralToWithdraw,
            minUsdc
        );

        // 1. Debt on Spoke reduced by 300 USDC
        uint256 debtAfter = spoke.usdcDebt(borrower);
        assertEq(debtAfter, 2200e6);

        // 2. Borrower received surplus USDC (swap produced $350, loan repaid $300 + $0.15 fee = ~$49.85 surplus)
        assertGt(usdc.balanceOf(borrower), 40e6);

        // 3. Zero custody: flashRepay contract has 0 USDC and 0 AAPLc
        assertEq(usdc.balanceOf(address(flashRepay)), 0);
        assertEq(aaplc.balanceOf(address(flashRepay)), 0);
    }
}
