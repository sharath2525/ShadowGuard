// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {ShadowGuard, IMag7SpokeMinimal, IGiverMinimal} from "../../src/ShadowGuard.sol";
import {ShadowGuardAutomationAdapter} from "../../src/ShadowGuardAutomationAdapter.sol";
import {MockUSDC, MockSpoke, MockGiver} from "./ShadowGuard.t.sol";

contract ShadowGuardAutomationTest is Test {
    MockUSDC internal usdc;
    MockSpoke internal spoke;
    MockGiver internal giver;
    ShadowGuard internal guard;
    ShadowGuardAutomationAdapter internal adapter;

    address internal borrower = address(0xAA11);
    address internal stranger = address(0xBB22);

    function setUp() public {
        usdc = new MockUSDC();
        spoke = new MockSpoke(address(usdc));
        giver = new MockGiver(address(usdc));

        spoke.setManagerActive(address(giver), true);
        giver.setSpokeRegistered(address(spoke), true);

        guard = new ShadowGuard(
            address(spoke),
            address(giver),
            address(usdc)
        );

        adapter = new ShadowGuardAutomationAdapter(address(guard));
    }

    function test_RegisterAndUnregisterBorrower() public {
        assertFalse(adapter.isBorrowerMonitored(borrower));
        adapter.registerBorrower(borrower);
        assertTrue(adapter.isBorrowerMonitored(borrower));

        address[] memory monitored = adapter.getMonitoredBorrowers();
        assertEq(monitored.length, 1);
        assertEq(monitored[0], borrower);

        // Duplicate registration reverts
        vm.expectRevert("already registered");
        adapter.registerBorrower(borrower);

        // Unregister
        adapter.unregisterBorrower(borrower);
        assertFalse(adapter.isBorrowerMonitored(borrower));
        assertEq(adapter.getMonitoredBorrowers().length, 0);
    }

    function test_CheckUpkeep_FalseWhenNotExecutable() public {
        adapter.registerBorrower(borrower);
        // Borrower has no config set yet
        (bool upkeepNeeded, bytes memory performData) = adapter.checkUpkeep("");
        assertFalse(upkeepNeeded);
        assertEq(performData.length, 0);
    }

    function test_CheckUpkeepAndPerformUpkeep_WhenExecutable() public {
        // 2026-11-13 19:00:00 UTC (inside Friday weekend window)
        vm.warp(1_794_592_800 + 3600);

        vm.startPrank(borrower);
        spoke.setUserPositionManager(address(giver), true);
        usdc.mint(borrower, 1_000e6);
        usdc.approve(address(guard), 1_000e6);

        guard.setConfig(
            true, // enabled
            300,  // cooldown
            410_400, // Friday 18:00
            5_400,   // Monday 01:30
            0,
            0,
            500e6,   // maxPerTx
            1.40e18, // target HF
            1.12e18  // emergency HF
        );
        vm.stopPrank();

        // Give borrower $12,000 collateral and $10,000 debt -> HF = 1.20
        spoke.setPosition(borrower, 12_000e18, 10_000e6, 1);

        adapter.registerBorrower(borrower);

        // checkUpkeep should now return true and encode [borrower]
        (bool upkeepNeeded, bytes memory performData) = adapter.checkUpkeep("");
        assertTrue(upkeepNeeded, "upkeep should be needed");

        address[] memory executableTargets = abi.decode(performData, (address[]));
        assertEq(executableTargets.length, 1);
        assertEq(executableTargets[0], borrower);

        // Perform upkeep as a Chainlink keeper
        adapter.performUpkeep(performData);

        // Borrower debt should have decreased and HF should be improved
        uint256 debtAfter = spoke.usdcDebt(borrower);
        assertLt(debtAfter, 10_000e6);
    }
}
