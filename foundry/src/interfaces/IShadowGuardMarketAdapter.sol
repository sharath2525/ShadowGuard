// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/**
 * @title IShadowGuardMarketAdapter
 * @notice Standardized interface for lending market adapters (Aave V4, Morpho Blue, Compound, etc.)
 */
interface IShadowGuardMarketAdapter {
    function marketName() external view returns (string memory);
    function lendingProtocol() external view returns (string memory);
    function isSingleDebtEligible(address user) external view returns (bool);
    function getAccountHealth(address user) external view returns (uint256 healthFactor1e18, uint256 totalDebtUsdc);
    function executeDefensiveRepay(address user, uint256 amountUsdc) external returns (uint256 actualRepaid);
}
