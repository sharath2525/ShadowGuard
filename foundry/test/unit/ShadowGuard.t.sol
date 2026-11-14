// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ShadowGuard, IMag7SpokeMinimal, IGiverMinimal} from "../../src/ShadowGuard.sol";

contract MockUSDC is ERC20 {
    constructor() ERC20("USD Coin", "USDC") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract MockSpoke is IMag7SpokeMinimal {
    uint256 public constant USDC_RESERVE_ID = 7;

    mapping(uint256 => Reserve) internal _reserves;
    mapping(uint256 => ReserveConfig) internal _configs;
    mapping(address => bool) public activeManagers;
    mapping(address => mapping(address => bool)) public userManagers;
    mapping(address => uint256) public collateralValueUsd1e18;
    mapping(address => uint256) public usdcDebt;
    mapping(address => uint256) public borrowCounts;

    constructor(address usdc) {
        _reserves[USDC_RESERVE_ID] = Reserve({
            underlying: usdc,
            hub: address(0x1111),
            assetId: 7,
            decimals: 6,
            collateralRisk: 0,
            flags: 0,
            dynamicConfigKey: 0
        });
        _configs[USDC_RESERVE_ID] = ReserveConfig({
            collateralRisk: 0,
            paused: false,
            frozen: false,
            borrowable: true,
            receiveSharesEnabled: true
        });
    }

    function setManagerActive(address pm, bool active) external {
        activeManagers[pm] = active;
    }

    function setUserPositionManager(address pm, bool approved) external {
        userManagers[msg.sender][pm] = approved;
    }

    function setUserPositionManagerFor(address user, address pm, bool approved) external {
        userManagers[user][pm] = approved;
    }

    function setReserveStatus(bool paused, bool frozen) external {
        _configs[USDC_RESERVE_ID].paused = paused;
        _configs[USDC_RESERVE_ID].frozen = frozen;
    }

    function setPosition(address user, uint256 collUsd1e18, uint256 debtUsdc, uint256 count) external {
        collateralValueUsd1e18[user] = collUsd1e18;
        usdcDebt[user] = debtUsdc;
        borrowCounts[user] = count;
    }

    function reduceDebt(address user, uint256 repayAssets) external returns (uint256 actual) {
        uint256 d = usdcDebt[user];
        actual = repayAssets > d ? d : repayAssets;
        usdcDebt[user] = d - actual;
        if (usdcDebt[user] == 0 && borrowCounts[user] == 1) {
            borrowCounts[user] = 0;
        }
    }

    function getReserveCount() external pure returns (uint256) {
        return 9;
    }

    function getReserve(uint256 reserveId) external view returns (Reserve memory) {
        return _reserves[reserveId];
    }

    function getReserveConfig(uint256 reserveId) external view returns (ReserveConfig memory) {
        return _configs[reserveId];
    }

    function getUserAccountData(address user) external view returns (UserAccountData memory data) {
        uint256 debtUsdc = usdcDebt[user];
        uint256 debt1e18 = debtUsdc * 1e12;
        uint256 hf = debt1e18 == 0 ? type(uint256).max : (collateralValueUsd1e18[user] * 1e18) / debt1e18;
        data = UserAccountData({
            riskPremium: 0,
            avgCollateralFactor: 7500,
            healthFactor: hf,
            totalCollateralValue: collateralValueUsd1e18[user],
            totalDebtValueRay: debtUsdc * 1e21,
            activeCollateralCount: 1,
            borrowCount: borrowCounts[user]
        });
    }

    function getUserTotalDebt(uint256 reserveId, address user) external view returns (uint256) {
        if (reserveId != USDC_RESERVE_ID) return 0;
        return usdcDebt[user];
    }

    function isPositionManagerActive(address pm) external view returns (bool) {
        return activeManagers[pm];
    }

    function isPositionManager(address user, address pm) external view returns (bool) {
        return activeManagers[pm] && userManagers[user][pm];
    }
}

contract MockGiver is IGiverMinimal {
    IERC20 public immutable usdc;
    mapping(address => bool) public registeredSpokes;
    uint256 public clampDustWei;

    constructor(address _usdc) {
        usdc = IERC20(_usdc);
    }

    function setSpokeRegistered(address spoke, bool ok) external {
        registeredSpokes[spoke] = ok;
    }

    function setClampDustWei(uint256 weiToLeave) external {
        clampDustWei = weiToLeave;
    }

    function isSpokeRegistered(address spoke) external view returns (bool) {
        return registeredSpokes[spoke];
    }

    function repayOnBehalfOf(
        address spoke,
        uint256 reserveId,
        uint256 amount,
        address onBehalfOf
    ) external returns (uint256 sharesRepaid, uint256 assetsRepaid) {
        require(registeredSpokes[spoke], "spoke not registered");
        require(reserveId == 7, "bad reserve");
        uint256 want = amount > clampDustWei ? amount - clampDustWei : amount;
        uint256 actual = MockSpoke(spoke).reduceDebt(onBehalfOf, want);
        if (actual > 0) {
            require(usdc.transferFrom(msg.sender, address(this), actual), "pull failed");
        }
        return (actual, actual);
    }
}

contract ShadowGuardUnitTest is Test {
    MockUSDC usdc;
    MockSpoke spoke;
    MockGiver giver;
    ShadowGuard guard;

    address borrower = makeAddr("borrower");
    address keeper = makeAddr("keeper");
    address attacker = makeAddr("attacker");

    uint32 constant FRI_18_00 = 410_400; // Fri 18:00 UTC
    uint32 constant MON_01_30 = 5_400;   // Mon 01:30 UTC
    uint256 constant TS_FRI_17_59_59 = 1_794_592_799; // 2026-11-13 17:59:59 UTC
    uint256 constant TS_FRI_18_00_00 = 1_794_592_800; // 2026-11-13 18:00:00 UTC
    uint256 constant TS_MON_01_30_00 = 1_794_792_600; // 2026-11-16 01:30:00 UTC
    uint256 constant TS_MON_01_30_01 = 1_794_792_601; // 2026-11-16 01:30:01 UTC

    uint40 constant TS_TG_START = 1_795_638_600; // 2026-11-25 20:30:00 UTC
    uint40 constant TS_TG_DAY   = 1_795_705_200; // 2026-11-26 15:00:00 UTC
    uint40 constant TS_TG_END   = 1_796_002_200; // 2026-11-30 01:30:00 UTC

    function setUp() public {
        vm.warp(TS_FRI_17_59_59);
        usdc = new MockUSDC();
        spoke = new MockSpoke(address(usdc));
        giver = new MockGiver(address(usdc));

        spoke.setManagerActive(address(giver), true);
        giver.setSpokeRegistered(address(spoke), true);

        guard = new ShadowGuard(address(spoke), address(giver), address(usdc));

        // Default borrower: $1,200 risk-adj collateral, $1,000 USDC debt -> HF = 1.20
        spoke.setPosition(borrower, 1_200e18, 1_000e6, 1);
        spoke.setUserPositionManagerFor(borrower, address(giver), true);
        usdc.mint(borrower, 5_000e6);
        vm.prank(borrower);
        usdc.approve(address(guard), 1_000e6);
    }

    function _setDefaultConfig() internal {
        vm.prank(borrower);
        guard.setConfig(true, 600, FRI_18_00, MON_01_30, 0, 0, 500e6, 1.40e18, 1.10e18);
    }

    // --- Constructor Tests ---

    function test_Constructor_SetsImmutablesAndDiscoversReserveId() public view {
        assertEq(address(guard.SPOKE()), address(spoke));
        assertEq(address(guard.GIVER()), address(giver));
        assertEq(address(guard.USDC()), address(usdc));
        assertEq(guard.usdcReserveId(), 7);
    }

    function test_Constructor_RevertsZeroAddress() public {
        vm.expectRevert(ShadowGuard.ZeroAddress.selector);
        new ShadowGuard(address(0), address(giver), address(usdc));
        vm.expectRevert(ShadowGuard.ZeroAddress.selector);
        new ShadowGuard(address(spoke), address(0), address(usdc));
        vm.expectRevert(ShadowGuard.ZeroAddress.selector);
        new ShadowGuard(address(spoke), address(giver), address(0));
    }

    function test_Constructor_RevertsGiverInactive() public {
        spoke.setManagerActive(address(giver), false);
        vm.expectRevert(ShadowGuard.GiverInactiveOnSpoke.selector);
        new ShadowGuard(address(spoke), address(giver), address(usdc));
    }

    function test_Constructor_RevertsSpokeUnregisteredOnGiver() public {
        giver.setSpokeRegistered(address(spoke), false);
        vm.expectRevert(ShadowGuard.SpokeNotRegisteredOnGiver.selector);
        new ShadowGuard(address(spoke), address(giver), address(usdc));
    }

    function test_Constructor_RevertsUsdcMissing() public {
        MockUSDC other = new MockUSDC();
        vm.expectRevert(ShadowGuard.UsdcReserveNotFound.selector);
        new ShadowGuard(address(spoke), address(giver), address(other));
    }

    function test_RejectsPlainEth() public {
        (bool ok, ) = address(guard).call{value: 1 ether}("");
        assertFalse(ok);
    }

    // --- Config Validation Tests ---

    function test_SetConfig_RevertsInvalidWindows() public {
        vm.startPrank(borrower);
        vm.expectRevert(ShadowGuard.InvalidWindow.selector);
        guard.setConfig(true, 300, 604_800, 100, 0, 0, 100e6, 1.30e18, 0);
        vm.expectRevert(ShadowGuard.InvalidWindow.selector);
        guard.setConfig(true, 300, 100, 604_800, 0, 0, 100e6, 1.30e18, 0);
        vm.stopPrank();
    }

    function test_SetConfig_RevertsInvalidTargetHf() public {
        vm.startPrank(borrower);
        vm.expectRevert(ShadowGuard.InvalidTargetHf.selector);
        guard.setConfig(true, 300, FRI_18_00, MON_01_30, 0, 0, 100e6, 1.049e18, 0);
        vm.expectRevert(ShadowGuard.InvalidTargetHf.selector);
        guard.setConfig(true, 300, FRI_18_00, MON_01_30, 0, 0, 100e6, 10.1e18, 0);
        vm.stopPrank();
    }

    function test_SetConfig_RevertsInvalidEmergencyHf() public {
        vm.startPrank(borrower);
        vm.expectRevert(ShadowGuard.InvalidEmergencyHf.selector);
        guard.setConfig(true, 300, FRI_18_00, MON_01_30, 0, 0, 100e6, 1.30e18, 1.01e18);
        vm.expectRevert(ShadowGuard.InvalidEmergencyHf.selector);
        guard.setConfig(true, 300, FRI_18_00, MON_01_30, 0, 0, 100e6, 1.30e18, 1.30e18);
        vm.stopPrank();
    }

    function test_SetConfig_RevertsLowCooldownOrLowMaxPerTx() public {
        vm.startPrank(borrower);
        vm.expectRevert(ShadowGuard.InvalidCooldown.selector);
        guard.setConfig(true, 299, FRI_18_00, MON_01_30, 0, 0, 100e6, 1.30e18, 0);
        vm.expectRevert(ShadowGuard.InvalidMaxPerTx.selector);
        guard.setConfig(true, 300, FRI_18_00, MON_01_30, 0, 0, 9.99e6, 1.30e18, 0);
        vm.stopPrank();
    }

    function test_SetConfig_RevertsBadHolidayTimestamps() public {
        vm.startPrank(borrower);
        vm.expectRevert(ShadowGuard.InvalidHolidayWindow.selector);
        guard.setConfig(true, 300, FRI_18_00, MON_01_30, 100, 0, 100e6, 1.30e18, 0);
        vm.expectRevert(ShadowGuard.InvalidHolidayWindow.selector);
        guard.setConfig(true, 300, FRI_18_00, MON_01_30, uint40(block.timestamp + 200), uint40(block.timestamp + 100), 100e6, 1.30e18, 0);
        vm.expectRevert(ShadowGuard.InvalidHolidayWindow.selector);
        guard.setConfig(true, 300, FRI_18_00, MON_01_30, uint40(block.timestamp - 100), uint40(block.timestamp - 1), 100e6, 1.30e18, 0);
        vm.stopPrank();
    }

    // --- Weekly Clock & Holiday Window Tests ---

    function test_WeeklyClock_Exact2026Timestamps() public view {
        assertFalse(guard.isInWeeklyWindow(FRI_18_00, MON_01_30, TS_FRI_17_59_59));
        assertTrue(guard.isInWeeklyWindow(FRI_18_00, MON_01_30, TS_FRI_18_00_00));
        assertTrue(guard.isInWeeklyWindow(FRI_18_00, MON_01_30, TS_MON_01_30_00));
        assertFalse(guard.isInWeeklyWindow(FRI_18_00, MON_01_30, TS_MON_01_30_01));
    }

    function test_WeeklyClock_NonWrappingIntraweekRange() public view {
        // Mon 09:00 UTC (32_400) -> Mon 17:00 UTC (61_200)
        uint256 mon1200 = 1_794_830_400; // 2026-11-16 12:00:00 UTC
        assertTrue(guard.isInWeeklyWindow(32_400, 61_200, mon1200));
        assertFalse(guard.isInWeeklyWindow(32_400, 61_200, TS_FRI_18_00_00));
    }

    function test_HolidayWindow_ThanksgivingActivationAndExpiry() public {
        vm.prank(borrower);
        guard.setConfig(true, 600, FRI_18_00, MON_01_30, TS_TG_START, TS_TG_END, 500e6, 1.40e18, 0);

        // Before Thanksgiving start (Thu Nov 19 or Wed Nov 25 20:29:59)
        vm.warp(TS_TG_START - 1);
        (bool exBefore, uint8 rBefore, , , , ) = guard.previewRepay(borrower);
        assertFalse(exBefore);
        assertEq(rBefore, guard.REASON_OUTSIDE_WINDOW());

        // Inside Thanksgiving closed day (Thu Nov 26 15:00 UTC)
        vm.warp(TS_TG_DAY);
        (bool exDuring, uint8 rDuring, uint256 needed, uint256 execAmt, , ) = guard.previewRepay(borrower);
        assertTrue(exDuring);
        assertEq(rDuring, guard.REASON_EXECUTABLE());
        // needed = ceil(1000e6 * (1.40 - 1.20) / 1.40) = ceil(142_857_142.857) = 142_857_143
        assertEq(needed, 142_857_143);
        assertEq(execAmt, 142_857_143);

        // After Thanksgiving ends (Mon Nov 30 01:30:01 UTC)
        vm.warp(TS_TG_END + 1);
        (bool exAfter, uint8 rAfter, , , , ) = guard.previewRepay(borrower);
        assertFalse(exAfter);
        assertEq(rAfter, guard.REASON_OUTSIDE_WINDOW());
    }

    // --- Core Execution & Exact Math Tests ---

    function test_ExecuteRepay_RestoresExactTargetHf() public {
        _setDefaultConfig();
        vm.warp(TS_FRI_18_00_00);

        vm.prank(keeper);
        uint256 repaid = guard.executeRepay(borrower);

        assertEq(repaid, 142_857_143);
        assertEq(usdc.balanceOf(address(guard)), 0);
        assertEq(usdc.allowance(address(guard), address(giver)), 0);

        IMag7SpokeMinimal.UserAccountData memory afterData = spoke.getUserAccountData(borrower);
        assertGe(afterData.healthFactor, 1.40e18);
    }

    function test_ExecuteRepay_ClampsToMaxPerTx() public {
        vm.prank(borrower);
        guard.setConfig(true, 600, FRI_18_00, MON_01_30, 0, 0, 50e6, 1.40e18, 0);
        vm.warp(TS_FRI_18_00_00);

        vm.prank(keeper);
        uint256 repaid = guard.executeRepay(borrower);
        assertEq(repaid, 50e6);
    }

    function test_ExecuteRepay_ClampsToWalletBalance() public {
        _setDefaultConfig();
        // Drain borrower to 40 USDC
        vm.prank(borrower);
        usdc.transfer(attacker, 4_960e6);
        vm.warp(TS_FRI_18_00_00);

        vm.prank(keeper);
        uint256 repaid = guard.executeRepay(borrower);
        assertEq(repaid, 40e6);
        assertEq(usdc.balanceOf(borrower), 0);
    }

    function test_ExecuteRepay_ClampsToAllowance() public {
        _setDefaultConfig();
        vm.prank(borrower);
        usdc.approve(address(guard), 25e6);
        vm.warp(TS_FRI_18_00_00);

        vm.prank(keeper);
        uint256 repaid = guard.executeRepay(borrower);
        assertEq(repaid, 25e6);
    }

    function test_ExecuteRepay_SucceedsWhenReserveFrozen() public {
        _setDefaultConfig();
        spoke.setReserveStatus(false, true);
        vm.warp(TS_FRI_18_00_00);

        vm.prank(keeper);
        uint256 repaid = guard.executeRepay(borrower);
        assertEq(repaid, 142_857_143);
    }

    // --- Emergency Mode Tests ---

    function test_EmergencyTrigger_DisabledWhenZero() public {
        vm.prank(borrower);
        guard.setConfig(true, 600, FRI_18_00, MON_01_30, 0, 0, 500e6, 1.40e18, 0);
        // HF drops to 1.05 outside window
        spoke.setPosition(borrower, 1_050e18, 1_000e6, 1);

        vm.prank(keeper);
        vm.expectRevert(ShadowGuard.TriggerConditionNotMet.selector);
        guard.executeRepay(borrower);
    }

    function test_EmergencyTrigger_FiresOutsideWindowAndLiftsToTarget() public {
        _setDefaultConfig(); // emergencyTriggerHf = 1.10, targetHfAtClose = 1.40
        // Outside window (TS_FRI_17_59_59), HF drops to 1.08
        spoke.setPosition(borrower, 1_080e18, 1_000e6, 1);

        vm.prank(keeper);
        uint256 repaid = guard.executeRepay(borrower);
        // needed = ceil(1000e6 * (1.40 - 1.08)/1.40) = ceil(228_571_428.57) = 228_571_429
        assertEq(repaid, 228_571_429);
        assertGe(spoke.getUserAccountData(borrower).healthFactor, 1.40e18);
    }

    // --- Anti-Griefing, Cooldown & Skip Tests ---

    function test_AntiGriefing_DustRevertsWithoutTouchingCooldown() public {
        _setDefaultConfig();
        vm.prank(borrower);
        usdc.approve(address(guard), 9.99e6); // < 10 USDC while debt = 1000 USDC
        vm.warp(TS_FRI_18_00_00);

        vm.prank(attacker);
        vm.expectRevert(ShadowGuard.ZeroOrDustRepay.selector);
        guard.executeRepay(borrower);

        (, , , , uint40 lastExec, , , , , , ) = guard.configs(borrower);
        assertEq(lastExec, 0);

        // Borrower tops up allowance and keeper can execute immediately!
        vm.prank(borrower);
        usdc.approve(address(guard), 500e6);
        vm.prank(keeper);
        uint256 repaid = guard.executeRepay(borrower);
        assertEq(repaid, 142_857_143);
    }

    function test_DustClearingFullDebt_SucceedsBelowTenUsdc() public {
        _setDefaultConfig();
        // Debt = 8 USDC, collateral = $9.60 (HF = 1.20)
        spoke.setPosition(borrower, 9.6e18, 8e6, 1);
        vm.prank(borrower);
        guard.setConfig(true, 600, FRI_18_00, MON_01_30, 0, 0, 500e6, 2.0e18, 0);
        // Wait: to clear 100% debt, targetHf needs needed == 8e6 -> set targetHf high or debt tiny with huge target
        // Here 8e6 * (2.0 - 1.2)/2.0 = 3.2e6 < 8e6 (not full debt, so dust!).
        vm.warp(TS_FRI_18_00_00);
        vm.prank(keeper);
        vm.expectRevert(ShadowGuard.ZeroOrDustRepay.selector);
        guard.executeRepay(borrower);

        // Now HF = 1.01, target = 10e18 -> needed = ceil(8e6 * (10 - 1.01)/10) = 7.192e6;
        // Still < 8e6. If collateral = 0 (HF = 0) -> needed = 8e6 == usdcDebt -> full clearance succeeds!
        spoke.setPosition(borrower, 0, 8e6, 1);
        vm.prank(keeper);
        uint256 repaid = guard.executeRepay(borrower);
        assertEq(repaid, 8e6);
        assertEq(spoke.getUserTotalDebt(7, borrower), 0);
    }

    function test_Cooldown_BlocksThirdPartyAllowsBorrowerBypass() public {
        vm.prank(borrower);
        guard.setConfig(true, 600, FRI_18_00, MON_01_30, 0, 0, 50e6, 1.40e18, 0);
        vm.warp(TS_FRI_18_00_00);

        vm.prank(keeper);
        guard.executeRepay(borrower);

        // 100s later: third-party keeper blocked
        vm.warp(TS_FRI_18_00_00 + 100);
        vm.prank(keeper);
        vm.expectRevert(ShadowGuard.CooldownActive.selector);
        guard.executeRepay(borrower);

        // Borrower bypasses cooldown
        vm.prank(borrower);
        uint256 selfRepaid = guard.executeRepay(borrower);
        assertEq(selfRepaid, 50e6);

        // After full cooldown (600s): keeper works again
        vm.warp(TS_FRI_18_00_00 + 700);
        vm.prank(keeper);
        uint256 laterRepaid = guard.executeRepay(borrower);
        assertGt(laterRepaid, 0);
    }

    function test_SkipNextWindow_SkipsScheduledUntilTimestamp() public {
        _setDefaultConfig();
        vm.warp(TS_FRI_18_00_00);

        vm.prank(borrower);
        guard.skipNextWindow(uint40(TS_MON_01_30_00 + 1));

        (bool ex, uint8 reason, , , , ) = guard.previewRepay(borrower);
        assertFalse(ex);
        assertEq(reason, guard.REASON_WINDOW_SKIPPED());

        vm.prank(keeper);
        vm.expectRevert(ShadowGuard.TriggerConditionNotMet.selector);
        guard.executeRepay(borrower);
    }

    function test_Disable_PreventsExecution() public {
        _setDefaultConfig();
        vm.prank(borrower);
        guard.disable();
        vm.warp(TS_FRI_18_00_00);

        vm.prank(keeper);
        vm.expectRevert(ShadowGuard.GuardNotEnabled.selector);
        guard.executeRepay(borrower);
    }

    // --- Revert & Edge Condition Tests ---

    function test_Reverts_UnsupportedDebtStates() public {
        _setDefaultConfig();
        vm.warp(TS_FRI_18_00_00);

        // borrowCount == 0
        spoke.setPosition(borrower, 1_200e18, 0, 0);
        vm.prank(keeper);
        vm.expectRevert(ShadowGuard.UnsupportedDebtState.selector);
        guard.executeRepay(borrower);

        // borrowCount == 2 (multi-debt)
        spoke.setPosition(borrower, 1_200e18, 1_000e6, 2);
        vm.prank(keeper);
        vm.expectRevert(ShadowGuard.UnsupportedDebtState.selector);
        guard.executeRepay(borrower);
    }

    function test_Reverts_WhenReservePaused() public {
        _setDefaultConfig();
        spoke.setReserveStatus(true, false);
        vm.warp(TS_FRI_18_00_00);

        vm.prank(keeper);
        vm.expectRevert(ShadowGuard.ReservePaused.selector);
        guard.executeRepay(borrower);
    }

    function test_Reverts_WhenGiverNotAuthorizedByBorrower() public {
        _setDefaultConfig();
        spoke.setUserPositionManagerFor(borrower, address(giver), false);
        vm.warp(TS_FRI_18_00_00);

        vm.prank(keeper);
        vm.expectRevert(ShadowGuard.GiverNotAuthorized.selector);
        guard.executeRepay(borrower);
    }

    function test_StrayDonationAndGiverClampSweep() public {
        _setDefaultConfig();
        // Stray donation sent directly to ShadowGuard before execution
        usdc.mint(address(guard), 77e6);
        // Giver pulls 2 wei less than requested amount
        giver.setClampDustWei(2);
        vm.warp(TS_FRI_18_00_00);

        uint256 borrowerBefore = usdc.balanceOf(borrower);
        vm.prank(keeper);
        uint256 repaid = guard.executeRepay(borrower);

        assertEq(repaid, 142_857_141);
        // Stray 77 USDC untouched; 2 wei leftover swept back to borrower
        assertEq(usdc.balanceOf(address(guard)), 77e6);
        assertEq(borrowerBefore - usdc.balanceOf(borrower), repaid);
        assertEq(usdc.allowance(address(guard), address(giver)), 0);
    }

    function test_SetConfig_PreservesLastExecutedAt() public {
        _setDefaultConfig();
        vm.warp(TS_FRI_18_00_00);
        vm.prank(keeper);
        guard.executeRepay(borrower);

        vm.warp(TS_FRI_18_00_00 + 50);
        vm.prank(borrower);
        guard.setConfig(true, 900, FRI_18_00, MON_01_30, 0, 0, 500e6, 1.50e18, 0);

        (, , , , uint40 lastExec, , , , , , ) = guard.configs(borrower);
        assertEq(lastExec, uint40(TS_FRI_18_00_00));
    }

    function test_PreviewRepay_ReasonCodesParity() public {
        // 1: disabled
        (bool ex, uint8 r, , , , ) = guard.previewRepay(borrower);
        assertFalse(ex);
        assertEq(r, guard.REASON_GUARD_DISABLED());

        _setDefaultConfig();

        // 2: GIVER unauthorized
        spoke.setUserPositionManagerFor(borrower, address(giver), false);
        (ex, r, , , , ) = guard.previewRepay(borrower);
        assertEq(r, guard.REASON_GIVER_NOT_AUTHORIZED());
        spoke.setUserPositionManagerFor(borrower, address(giver), true);

        // 3: Multi-debt
        spoke.setPosition(borrower, 1_200e18, 1_000e6, 2);
        (ex, r, , , , ) = guard.previewRepay(borrower);
        assertEq(r, guard.REASON_UNSUPPORTED_DEBT_STATE());
        spoke.setPosition(borrower, 1_200e18, 1_000e6, 1);

        // 4: Paused
        spoke.setReserveStatus(true, false);
        (ex, r, , , , ) = guard.previewRepay(borrower);
        assertEq(r, guard.REASON_RESERVE_PAUSED());
        spoke.setReserveStatus(false, false);

        // 5: Healthy above target
        spoke.setPosition(borrower, 1_500e18, 1_000e6, 1);
        (ex, r, , , , ) = guard.previewRepay(borrower);
        assertEq(r, guard.REASON_HEALTH_ABOVE_TARGET());
        spoke.setPosition(borrower, 1_200e18, 1_000e6, 1);

        // 6: Outside window
        (ex, r, , , , ) = guard.previewRepay(borrower);
        assertEq(r, guard.REASON_OUTSIDE_WINDOW());

        // 7: Window skipped
        vm.warp(TS_FRI_18_00_00);
        vm.prank(borrower);
        guard.skipNextWindow(uint40(TS_MON_01_30_00 + 1));
        (ex, r, , , , ) = guard.previewRepay(borrower);
        assertEq(r, guard.REASON_WINDOW_SKIPPED());

        // Reset skipUntil via setConfig with 50 USDC maxPerTx so position stays below 1.40 after 1st partial repay
        vm.prank(borrower);
        guard.setConfig(true, 600, FRI_18_00, MON_01_30, 0, 0, 50e6, 1.40e18, 1.10e18);

        // 9: Zero or dust repay (0 USDC allowance)
        vm.prank(borrower);
        usdc.approve(address(guard), 5e6);
        (ex, r, , , , ) = guard.previewRepay(borrower);
        assertEq(r, guard.REASON_ZERO_OR_DUST_REPAY());
        vm.prank(borrower);
        usdc.approve(address(guard), 1_000e6);

        // 8: Cooldown active for keeper (first 50 USDC repay leaves HF ~1.263 < 1.40)
        vm.prank(keeper);
        guard.executeRepay(borrower);
        vm.prank(keeper);
        (ex, r, , , , ) = guard.previewRepay(borrower);
        assertEq(r, guard.REASON_COOLDOWN_ACTIVE());
    }
}
