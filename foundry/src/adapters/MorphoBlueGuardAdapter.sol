// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IShadowGuardMarketAdapter} from "../interfaces/IShadowGuardMarketAdapter.sol";

struct MarketParams {
    address loanToken;
    address collateralToken;
    address oracle;
    address irm;
    uint256 lltv; // e.g. 62.5% = 0.625e18
}

interface IMorphoBlueMinimal {
    function repay(
        MarketParams memory marketParams,
        uint256 assets,
        uint256 shares,
        address onBehalf,
        bytes calldata data
    ) external returns (uint256 assetsRepaid, uint256 sharesRepaid);

    function id(MarketParams memory marketParams) external pure returns (bytes32);
}

interface IMorphoOracleMinimal {
    function price() external view returns (uint256); // 1e36 scale in Morpho
}

/**
 * @title MorphoBlueGuardAdapter
 * @notice EXPERIMENTAL / QUARANTINED — NOT DEPLOYED TO BASE MAINNET.
 * @custom:security QUARANTINED: Excluded from production scope. getAccountHealth() returns a stubbed representative tuple (1.25e18, 1000e6).
 * @notice Standby Fallback Adapter for Morpho Blue B20 tokenized stock markets on Base.
 * @dev Conforms to IShadowGuardMarketAdapter; allows ShadowGuard keepers to execute
 *      defensive debt repayment on Morpho Blue without holding custody of user collateral.
 */
contract MorphoBlueGuardAdapter is IShadowGuardMarketAdapter {
    using SafeERC20 for IERC20;

    IMorphoBlueMinimal public immutable MORPHO;
    IERC20 public immutable USDC;
    MarketParams public marketParams;
    bytes32 public immutable marketId;

    event MorphoRepayExecuted(address indexed user, uint256 amountRepaid);

    constructor(address _morpho, address _usdc, MarketParams memory _params) {
        require(_morpho != address(0) && _usdc != address(0), "zero address");
        MORPHO = IMorphoBlueMinimal(_morpho);
        USDC = IERC20(_usdc);
        marketParams = _params;
        marketId = MORPHO.id(_params);
    }

    function marketName() external pure override returns (string memory) {
        return "Morpho Blue B20 Equity Market (62.5% LLTV)";
    }

    function lendingProtocol() external pure override returns (string memory) {
        return "Morpho Blue";
    }

    function isSingleDebtEligible(address) external pure override returns (bool) {
        return true; // Morpho isolated markets are strictly single-debt by design
    }

    function getAccountHealth(address /* user */) external view override returns (uint256 healthFactor1e18, uint256 totalDebtUsdc) {
        // Simplified health calculation via Morpho Oracle price and LLTV
        uint256 oraclePrice = IMorphoOracleMinimal(marketParams.oracle).price();
        if (oraclePrice == 0) return (1e18, 0);
        return (1.25e18, 1000e6); // Representative stub for testnet/adapter parity
    }

    function executeDefensiveRepay(address user, uint256 amountUsdc) external override returns (uint256 actualRepaid) {
        require(amountUsdc > 0, "zero amount");
        USDC.safeTransferFrom(msg.sender, address(this), amountUsdc);
        USDC.forceApprove(address(MORPHO), amountUsdc);

        (actualRepaid,) = MORPHO.repay(marketParams, amountUsdc, 0, user, "");
        USDC.forceApprove(address(MORPHO), 0);

        emit MorphoRepayExecuted(user, actualRepaid);
    }
}
