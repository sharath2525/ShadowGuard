// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {
    MorphoBlueGuardAdapter,
    MarketParams,
    IMorphoBlueMinimal,
    IMorphoOracleMinimal
} from "../../src/adapters/MorphoBlueGuardAdapter.sol";
import {MockUSDC} from "./ShadowGuard.t.sol";

contract MockMorpho is IMorphoBlueMinimal {
    IERC20 public usdc;

    constructor(address _usdc) {
        usdc = IERC20(_usdc);
    }

    function repay(
        MarketParams memory,
        uint256 assets,
        uint256,
        address,
        bytes calldata
    ) external override returns (uint256, uint256) {
        require(usdc.transferFrom(msg.sender, address(this), assets), "pull failed");
        return (assets, assets);
    }

    function id(MarketParams memory marketParams) external pure override returns (bytes32) {
        return keccak256(abi.encode(marketParams));
    }
}

contract MockMorphoOracle is IMorphoOracleMinimal {
    function price() external pure override returns (uint256) {
        return 1e36; // 1:1 scale
    }
}

contract MorphoBlueGuardAdapterTest is Test {
    MockUSDC usdc;
    MockMorpho morpho;
    MockMorphoOracle oracle;
    MorphoBlueGuardAdapter adapter;

    address borrower = address(0x4444);

    function setUp() public {
        usdc = new MockUSDC();
        morpho = new MockMorpho(address(usdc));
        oracle = new MockMorphoOracle();

        MarketParams memory params = MarketParams({
            loanToken: address(usdc),
            collateralToken: address(0x5555),
            oracle: address(oracle),
            irm: address(0x6666),
            lltv: 625_000_000_000_000_000 // 62.5%
        });

        adapter = new MorphoBlueGuardAdapter(address(morpho), address(usdc), params);
    }

    function test_MorphoAdapter_MetadataAndRepay() public {
        assertEq(adapter.lendingProtocol(), "Morpho Blue");
        assertTrue(adapter.isSingleDebtEligible(borrower));

        // Fund caller and approve adapter to execute defensive repay
        usdc.mint(address(this), 500e6);
        usdc.approve(address(adapter), 500e6);

        uint256 repaid = adapter.executeDefensiveRepay(borrower, 500e6);
        assertEq(repaid, 500e6);
        assertEq(usdc.balanceOf(address(morpho)), 500e6);
        assertEq(usdc.balanceOf(address(adapter)), 0, "residual balance in adapter");
    }
}
