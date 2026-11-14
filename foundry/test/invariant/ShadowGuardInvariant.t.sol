// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {ShadowGuard} from "../../src/ShadowGuard.sol";
import {MockUSDC, MockSpoke, MockGiver} from "../unit/ShadowGuard.t.sol";

contract ShadowGuardHandler is Test {
    ShadowGuard public immutable guard;
    MockUSDC public immutable usdc;
    MockSpoke public immutable spoke;
    MockGiver public immutable giver;
    address public immutable borrower;
    address public immutable keeper;
    address public immutable attacker;

    uint256 public expectedGuardBalance;
    uint40 public prevLastExecutedAt;

    constructor(
        ShadowGuard _guard,
        MockUSDC _usdc,
        MockSpoke _spoke,
        MockGiver _giver,
        address _borrower,
        address _keeper,
        address _attacker
    ) {
        guard = _guard;
        usdc = _usdc;
        spoke = _spoke;
        giver = _giver;
        borrower = _borrower;
        keeper = _keeper;
        attacker = _attacker;
    }

    function act_configure(
        bool enabled,
        uint24 cooldown,
        uint32 winStart,
        uint32 winEnd,
        uint96 maxPerTx,
        uint96 targetHf,
        uint96 emergHf
    ) external {
        uint24 cd = uint24(bound(cooldown, 300, 86_400));
        uint32 ws = uint32(bound(winStart, 0, 604_799));
        uint32 we = uint32(bound(winEnd, 0, 604_799));
        uint96 mpt = uint96(bound(maxPerTx, 10e6, 10_000e6));
        uint96 thf = uint96(bound(targetHf, 1.05e18, 3.00e18));
        uint96 ehf = emergHf % 3 == 0 ? 0 : uint96(bound(emergHf, 1.02e18, thf - 1));

        vm.prank(borrower);
        guard.setConfig(enabled, cd, ws, we, 0, 0, mpt, thf, ehf);
    }

    function act_setAllowance(uint256 amt) external {
        uint256 a = bound(amt, 0, 10_000e6);
        vm.prank(borrower);
        usdc.approve(address(guard), a);
    }

    function act_mintBorrower(uint256 amt) external {
        uint256 a = bound(amt, 0, 5_000e6);
        usdc.mint(borrower, a);
    }

    function act_setPosition(uint256 collUsd, uint256 debtUsdc, uint8 bCount) external {
        uint256 c = bound(collUsd, 50e18, 20_000e18);
        uint256 d = bound(debtUsdc, 0, 10_000e6);
        uint256 bc = d == 0 ? 0 : (bCount % 5 == 0 ? 2 : 1);
        spoke.setPosition(borrower, c, d, bc);
    }

    function act_toggleGiver(bool approved) external {
        spoke.setUserPositionManagerFor(borrower, address(giver), approved);
    }

    function act_warp(uint256 deltaSec) external {
        uint256 step = bound(deltaSec, 1, 3 days);
        vm.warp(block.timestamp + step);
    }

    function act_donateToGuard(uint256 amt) external {
        uint256 a = bound(amt, 1, 100e6);
        usdc.mint(address(guard), a);
        expectedGuardBalance += a;
    }

    function act_executeAsKeeper() external {
        _executeAs(keeper);
    }

    function act_executeAsBorrower() external {
        _executeAs(borrower);
    }

    function act_attackerTryConfig() external {
        // Must NEVER mutate borrower's config
        vm.prank(attacker);
        try guard.disable() {} catch {}
    }

    function _executeAs(address caller) internal {
        uint256 oldDebt = spoke.getUserTotalDebt(7, borrower);
        uint256 oldHf = spoke.getUserAccountData(borrower).healthFactor;
        uint256 balBefore = usdc.balanceOf(borrower);
        uint256 allowBefore = usdc.allowance(borrower, address(guard));
        (, , , , , , , , uint96 maxPerTx, , ) = guard.configs(borrower);

        vm.prank(caller);
        try guard.executeRepay(borrower) returns (uint256 actualRepaid) {
            uint256 newDebt = spoke.getUserTotalDebt(7, borrower);
            uint256 newHf = spoke.getUserAccountData(borrower).healthFactor;

            // INV-4 assertions directly on every successful execution
            assertLt(newDebt, oldDebt, "INV-4: debt must decrease");
            assertGe(newHf, oldHf, "INV-4: HF must not decrease");
            assertLe(actualRepaid, maxPerTx, "INV-4: exceeded maxPerTx");
            assertLe(actualRepaid, allowBefore, "INV-4: exceeded allowance");
            assertLe(actualRepaid, balBefore, "INV-4: exceeded balance");

            // INV-3: lastExecutedAt updated only on valid non-dust or full repay
            (, , , , uint40 newLastExec, , , , , , ) = guard.configs(borrower);
            assertEq(newLastExec, uint40(block.timestamp), "INV-3: timestamp mismatch");
            assertTrue(actualRepaid > 0 && (actualRepaid >= 10e6 || newDebt == 0), "INV-3: invalid repay size");
            prevLastExecutedAt = newLastExec;
        } catch {
            // Reverted execution must NEVER touch lastExecutedAt
            (, , , , uint40 afterLastExec, , , , , , ) = guard.configs(borrower);
            assertEq(afterLastExec, prevLastExecutedAt, "INV-3: revert mutated lastExecutedAt");
        }
    }
}

contract ShadowGuardInvariantTest is Test {
    MockUSDC usdc;
    MockSpoke spoke;
    MockGiver giver;
    ShadowGuard guard;
    ShadowGuardHandler handler;

    address borrower = makeAddr("borrower");
    address keeper = makeAddr("keeper");
    address attacker = makeAddr("attacker");

    function setUp() public {
        vm.warp(1_794_592_800);
        usdc = new MockUSDC();
        spoke = new MockSpoke(address(usdc));
        giver = new MockGiver(address(usdc));

        spoke.setManagerActive(address(giver), true);
        giver.setSpokeRegistered(address(spoke), true);

        guard = new ShadowGuard(address(spoke), address(giver), address(usdc));
        spoke.setPosition(borrower, 1_200e18, 1_000e6, 1);
        spoke.setUserPositionManagerFor(borrower, address(giver), true);
        usdc.mint(borrower, 5_000e6);
        vm.prank(borrower);
        usdc.approve(address(guard), 1_000e6);

        handler = new ShadowGuardHandler(guard, usdc, spoke, giver, borrower, keeper, attacker);
        targetContract(address(handler));
    }

    function invariant_INV1_ZeroUnexpectedBalanceDelta() public view {
        assertEq(usdc.balanceOf(address(guard)), handler.expectedGuardBalance());
    }

    function invariant_INV2_ZeroGiverAllowance() public view {
        assertEq(usdc.allowance(address(guard), address(giver)), 0);
    }

    function invariant_INV3_LastExecutedAtIntegrity() public view {
        (, , , , uint40 lastExec, , , , , , ) = guard.configs(borrower);
        assertEq(lastExec, handler.prevLastExecutedAt());
    }
}
