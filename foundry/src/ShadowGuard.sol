// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

interface IMag7SpokeMinimal {
    struct Reserve {
        address underlying;
        address hub;
        uint16 assetId;
        uint8 decimals;
        uint24 collateralRisk;
        uint8 flags;
        uint32 dynamicConfigKey;
    }

    struct ReserveConfig {
        uint24 collateralRisk;
        bool paused;
        bool frozen;
        bool borrowable;
        bool receiveSharesEnabled;
    }

    struct UserAccountData {
        uint256 riskPremium;
        uint256 avgCollateralFactor;
        uint256 healthFactor;
        uint256 totalCollateralValue;
        uint256 totalDebtValueRay;
        uint256 activeCollateralCount;
        uint256 borrowCount;
    }

    function getReserveCount() external view returns (uint256);
    function getReserve(uint256 reserveId) external view returns (Reserve memory);
    function getReserveConfig(uint256 reserveId) external view returns (ReserveConfig memory);
    function getUserAccountData(address user) external view returns (UserAccountData memory);
    function getUserTotalDebt(uint256 reserveId, address user) external view returns (uint256);
    function isPositionManagerActive(address positionManager) external view returns (bool);
    function isPositionManager(address user, address positionManager) external view returns (bool);
}

interface IGiverMinimal {
    function isSpokeRegistered(address spoke) external view returns (bool);
    function repayOnBehalfOf(
        address spoke,
        uint256 reserveId,
        uint256 amount,
        address onBehalfOf
    ) external returns (uint256 sharesRepaid, uint256 assetsRepaid);
}

/**
 * @title ShadowGuard
 * @notice Non-custodial, zero-fee, immutable defensive USDC debt guardrail for Aave V4 MAG7_SPOKE.
 * @dev Never custodies user funds between transactions. Executes strictly bounded USDC repayments
 *      via GIVER_POSITION_MANAGER to restore a borrower's Health Factor toward targetHfAtClose.
 */
contract ShadowGuard is ReentrancyGuard {
    using SafeERC20 for IERC20;

    // -------------------------------------------------------------------------
    // Constants & Immutables
    // -------------------------------------------------------------------------

    uint256 public constant WEEK = 7 days; // 604_800 seconds
    /// @dev Unix epoch 0 (1970-01-01 00:00:00 UTC) was Thursday. Adding 3 days shifts Monday 00:00:00 UTC -> 0.
    uint256 public constant MONDAY_OFFSET = 3 days; // 259_200 seconds
    uint256 public constant MIN_REPAY = 10e6; // 10 USDC (6 decimals)
    uint256 public constant MIN_COOLDOWN = 300; // 5 minutes
    uint96 public constant MIN_TARGET_HF = 1.05e18;
    uint96 public constant MAX_TARGET_HF = 10e18;
    uint96 public constant MIN_EMERGENCY_HF = 1.02e18;

    IMag7SpokeMinimal public immutable SPOKE;
    IGiverMinimal public immutable GIVER;
    IERC20 public immutable USDC;
    uint256 public immutable usdcReserveId;

    // -------------------------------------------------------------------------
    // Preview Reason Codes
    // -------------------------------------------------------------------------

    uint8 public constant REASON_EXECUTABLE = 0;
    uint8 public constant REASON_GUARD_DISABLED = 1;
    uint8 public constant REASON_GIVER_NOT_AUTHORIZED = 2;
    uint8 public constant REASON_UNSUPPORTED_DEBT_STATE = 3;
    uint8 public constant REASON_RESERVE_PAUSED = 4;
    uint8 public constant REASON_HEALTH_ABOVE_TARGET = 5;
    uint8 public constant REASON_OUTSIDE_WINDOW = 6;
    uint8 public constant REASON_WINDOW_SKIPPED = 7;
    uint8 public constant REASON_COOLDOWN_ACTIVE = 8;
    uint8 public constant REASON_ZERO_OR_DUST_REPAY = 9;

    // -------------------------------------------------------------------------
    // Storage (3-Slot Packed GuardConfig per Borrower)
    // -------------------------------------------------------------------------

    struct GuardConfig {
        // Slot 0 (256 bits)
        bool enabled;
        uint24 cooldownSec;
        uint32 windowStartSec;
        uint32 windowEndSec;
        uint40 lastExecutedAt;
        uint40 skipUntil;
        uint40 holidayStart;
        uint40 holidayEnd;
        // Slot 1 (192 bits)
        uint96 maxPerTx;
        uint96 targetHfAtClose;
        // Slot 2 (96 bits)
        uint96 emergencyTriggerHf;
    }

    mapping(address borrower => GuardConfig) public configs;

    // -------------------------------------------------------------------------
    // Events & Errors
    // -------------------------------------------------------------------------

    event GuardConfigured(
        address indexed borrower,
        bool enabled,
        uint24 cooldownSec,
        uint32 windowStartSec,
        uint32 windowEndSec,
        uint40 holidayStart,
        uint40 holidayEnd,
        uint96 maxPerTx,
        uint96 targetHfAtClose,
        uint96 emergencyTriggerHf
    );
    event GuardDisabled(address indexed borrower);
    event NextWindowSkipped(address indexed borrower, uint40 untilTimestamp);
    event RepayExecuted(
        address indexed borrower,
        address indexed executor,
        uint256 usdcRepaid,
        uint256 hfBefore,
        uint256 hfAfter,
        bool isEmergency
    );

    error ZeroAddress();
    error GiverInactiveOnSpoke();
    error SpokeNotRegisteredOnGiver();
    error UsdcReserveNotFound();
    error InvalidWindow();
    error InvalidTargetHf();
    error InvalidEmergencyHf();
    error InvalidCooldown();
    error InvalidMaxPerTx();
    error InvalidHolidayWindow();
    error InvalidSkipTimestamp();

    error GuardNotEnabled();
    error GiverNotAuthorized();
    error UnsupportedDebtState();
    error ReservePaused();
    error TriggerConditionNotMet();
    error CooldownActive();
    error ZeroOrDustRepay();

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    constructor(address _spoke, address _giver, address _usdc) {
        if (_spoke == address(0) || _giver == address(0) || _usdc == address(0)) {
            revert ZeroAddress();
        }

        IMag7SpokeMinimal spoke_ = IMag7SpokeMinimal(_spoke);
        IGiverMinimal giver_ = IGiverMinimal(_giver);

        if (!spoke_.isPositionManagerActive(_giver)) {
            revert GiverInactiveOnSpoke();
        }
        if (!giver_.isSpokeRegistered(_spoke)) {
            revert SpokeNotRegisteredOnGiver();
        }

        uint256 count = spoke_.getReserveCount();
        uint256 foundId = type(uint256).max;
        for (uint256 i = 0; i < count; ++i) {
            if (spoke_.getReserve(i).underlying == _usdc) {
                foundId = i;
                break;
            }
        }
        if (foundId == type(uint256).max) {
            revert UsdcReserveNotFound();
        }

        SPOKE = spoke_;
        GIVER = giver_;
        USDC = IERC20(_usdc);
        usdcReserveId = foundId;
    }

    // -------------------------------------------------------------------------
    // Borrower Configuration Mutators
    // -------------------------------------------------------------------------

    function setConfig(
        bool enabled,
        uint24 cooldownSec,
        uint32 windowStartSec,
        uint32 windowEndSec,
        uint40 holidayStart,
        uint40 holidayEnd,
        uint96 maxPerTx,
        uint96 targetHfAtClose,
        uint96 emergencyTriggerHf
    ) external {
        if (windowStartSec >= WEEK || windowEndSec >= WEEK) revert InvalidWindow();
        if (targetHfAtClose < MIN_TARGET_HF || targetHfAtClose > MAX_TARGET_HF) revert InvalidTargetHf();
        if (
            emergencyTriggerHf != 0 &&
            (emergencyTriggerHf < MIN_EMERGENCY_HF || emergencyTriggerHf >= targetHfAtClose)
        ) {
            revert InvalidEmergencyHf();
        }
        if (cooldownSec < MIN_COOLDOWN) revert InvalidCooldown();
        if (maxPerTx < MIN_REPAY) revert InvalidMaxPerTx();
        if (
            !((holidayStart == 0 && holidayEnd == 0) ||
                (holidayEnd > holidayStart && holidayEnd > block.timestamp))
        ) {
            revert InvalidHolidayWindow();
        }

        uint40 existingLastExecutedAt = configs[msg.sender].lastExecutedAt;

        configs[msg.sender] = GuardConfig({
            enabled: enabled,
            cooldownSec: cooldownSec,
            windowStartSec: windowStartSec,
            windowEndSec: windowEndSec,
            lastExecutedAt: existingLastExecutedAt,
            skipUntil: 0,
            holidayStart: holidayStart,
            holidayEnd: holidayEnd,
            maxPerTx: maxPerTx,
            targetHfAtClose: targetHfAtClose,
            emergencyTriggerHf: emergencyTriggerHf
        });

        emit GuardConfigured(
            msg.sender,
            enabled,
            cooldownSec,
            windowStartSec,
            windowEndSec,
            holidayStart,
            holidayEnd,
            maxPerTx,
            targetHfAtClose,
            emergencyTriggerHf
        );
    }

    function disable() external {
        configs[msg.sender].enabled = false;
        emit GuardDisabled(msg.sender);
    }

    function skipNextWindow(uint40 untilTimestamp) external {
        if (untilTimestamp != 0 && untilTimestamp <= block.timestamp) {
            revert InvalidSkipTimestamp();
        }
        configs[msg.sender].skipUntil = untilTimestamp;
        emit NextWindowSkipped(msg.sender, untilTimestamp);
    }

    // -------------------------------------------------------------------------
    // Core Execution & Deterministic Preview
    // -------------------------------------------------------------------------

    function executeRepay(address borrower) external nonReentrant returns (uint256 actualRepaid) {
        GuardConfig storage cfg = configs[borrower];
        EvalResult memory ev = _evaluate(cfg, borrower, msg.sender);

        if (!ev.executable) {
            uint8 code = ev.reasonCode;
            // slither-disable-next-line incorrect-equality
            if (code == REASON_GUARD_DISABLED) revert GuardNotEnabled();
            // slither-disable-next-line incorrect-equality
            if (code == REASON_GIVER_NOT_AUTHORIZED) revert GiverNotAuthorized();
            // slither-disable-next-line incorrect-equality
            if (code == REASON_UNSUPPORTED_DEBT_STATE) revert UnsupportedDebtState();
            // slither-disable-next-line incorrect-equality
            if (code == REASON_RESERVE_PAUSED) revert ReservePaused();
            // slither-disable-next-line incorrect-equality
            if (code == REASON_HEALTH_ABOVE_TARGET || code == REASON_OUTSIDE_WINDOW || code == REASON_WINDOW_SKIPPED) revert TriggerConditionNotMet();
            // slither-disable-next-line incorrect-equality
            if (code == REASON_COOLDOWN_ACTIVE) revert CooldownActive();
            revert ZeroOrDustRepay();
        }

        // CEI: commit timestamp BEFORE any external token/protocol calls
        cfg.lastExecutedAt = uint40(block.timestamp);

        uint256 amount = ev.executableUsdc;
        uint256 balBefore = USDC.balanceOf(address(this));

        // Safe: borrower opted in via configs[msg.sender], authorized GIVER on SPOKE, and funds pay only borrower's own debt.
        // slither-disable-next-line arbitrary-send-erc20
        USDC.safeTransferFrom(borrower, address(this), amount);
        USDC.forceApprove(address(GIVER), amount);

        // Safe: nonReentrant + CEI committed above; sharesRepaid intentionally unused in favor of assetsRepaid.
        // slither-disable-next-line reentrancy-balance,unused-return
        (, actualRepaid) = GIVER.repayOnBehalfOf(address(SPOKE), usdcReserveId, amount, borrower);

        USDC.forceApprove(address(GIVER), 0);

        uint256 balAfter = USDC.balanceOf(address(this));
        if (balAfter > balBefore) {
            USDC.safeTransfer(borrower, balAfter - balBefore);
        }

        uint256 remainingDebt = SPOKE.getUserTotalDebt(usdcReserveId, borrower);
        // slither-disable-next-line incorrect-equality
        if (actualRepaid == 0 || (actualRepaid < MIN_REPAY && remainingDebt > 0)) {
            revert ZeroOrDustRepay();
        }

        uint256 hfAfter = SPOKE.getUserAccountData(borrower).healthFactor;
        emit RepayExecuted(borrower, msg.sender, actualRepaid, ev.currentHf, hfAfter, ev.isEmergency);
    }

    function previewRepay(
        address borrower
    )
        external
        view
        returns (
            bool executable,
            uint8 reasonCode,
            uint256 neededUsdc,
            uint256 executableUsdc,
            uint256 currentHf,
            uint256 projectedHf
        )
    {
        GuardConfig memory cfg = configs[borrower];
        EvalResult memory ev = _evaluate(cfg, borrower, msg.sender);
        return (ev.executable, ev.reasonCode, ev.neededUsdc, ev.executableUsdc, ev.currentHf, ev.projectedHf);
    }

    function isInWeeklyWindow(uint32 startSec, uint32 endSec, uint256 ts) external pure returns (bool) {
        return _isInWeeklyWindow(startSec, endSec, ts);
    }

    // -------------------------------------------------------------------------
    // Internal Evaluation & Time Helpers
    // -------------------------------------------------------------------------

    struct EvalResult {
        bool executable;
        uint8 reasonCode;
        uint256 neededUsdc;
        uint256 executableUsdc;
        uint256 currentHf;
        uint256 projectedHf;
        bool isEmergency;
    }

    function _evaluate(
        GuardConfig memory cfg,
        address borrower,
        address caller
    ) internal view returns (EvalResult memory res) {
        if (!cfg.enabled) {
            res.reasonCode = REASON_GUARD_DISABLED;
            return res;
        }
        if (!SPOKE.isPositionManager(borrower, address(GIVER))) {
            res.reasonCode = REASON_GIVER_NOT_AUTHORIZED;
            return res;
        }

        IMag7SpokeMinimal.UserAccountData memory data = SPOKE.getUserAccountData(borrower);
        res.currentHf = data.healthFactor;
        res.projectedHf = data.healthFactor;

        uint256 usdcDebt = SPOKE.getUserTotalDebt(usdcReserveId, borrower);
        if (data.borrowCount != 1 || usdcDebt == 0) {
            res.reasonCode = REASON_UNSUPPORTED_DEBT_STATE;
            return res;
        }

        if (SPOKE.getReserveConfig(usdcReserveId).paused) {
            res.reasonCode = REASON_RESERVE_PAUSED;
            return res;
        }

        (bool triggerOk, uint8 triggerFailCode, bool isEmerg) = _evaluateTrigger(cfg, data.healthFactor);
        if (!triggerOk) {
            res.reasonCode = triggerFailCode;
            return res;
        }

        if (
            caller != borrower &&
            cfg.lastExecutedAt != 0 &&
            block.timestamp < uint256(cfg.lastExecutedAt) + cfg.cooldownSec
        ) {
            res.reasonCode = REASON_COOLDOWN_ACTIVE;
            return res;
        }

        uint256 needed = Math.mulDiv(
            usdcDebt,
            uint256(cfg.targetHfAtClose) - data.healthFactor,
            uint256(cfg.targetHfAtClose),
            Math.Rounding.Ceil
        );
        if (needed > usdcDebt) {
            needed = usdcDebt;
        }
        res.neededUsdc = needed;

        uint256 amount = _computeCappedAmount(needed, cfg.maxPerTx, usdcDebt, borrower);

        // slither-disable-next-line incorrect-equality
        if (amount == 0 || (amount < MIN_REPAY && amount < usdcDebt)) {
            res.executableUsdc = 0;
            res.reasonCode = REASON_ZERO_OR_DUST_REPAY;
            return res;
        }

        res.executable = true;
        res.reasonCode = REASON_EXECUTABLE;
        res.executableUsdc = amount;
        res.isEmergency = isEmerg;
        res.projectedHf = amount >= usdcDebt
            ? type(uint256).max
            : Math.mulDiv(data.healthFactor, usdcDebt, usdcDebt - amount);
    }

    function _evaluateTrigger(
        GuardConfig memory cfg,
        uint256 currentHf
    ) internal view returns (bool triggerOk, uint8 failCode, bool isEmergency) {
        bool inWeekly = _isInWeeklyWindow(cfg.windowStartSec, cfg.windowEndSec, block.timestamp);
        bool inHoliday = (cfg.holidayStart != 0 &&
            block.timestamp >= cfg.holidayStart &&
            block.timestamp <= cfg.holidayEnd);
        bool scheduledWindow = inWeekly || inHoliday;
        bool notSkipped = block.timestamp >= cfg.skipUntil;

        bool scheduledActive = scheduledWindow && notSkipped && (currentHf < cfg.targetHfAtClose);
        bool emergencyActive = (cfg.emergencyTriggerHf != 0) && (currentHf < cfg.emergencyTriggerHf);

        if (!scheduledActive && !emergencyActive) {
            if (scheduledWindow && !notSkipped && currentHf < cfg.targetHfAtClose) {
                return (false, REASON_WINDOW_SKIPPED, false);
            }
            if (currentHf >= cfg.targetHfAtClose) {
                return (false, REASON_HEALTH_ABOVE_TARGET, false);
            }
            return (false, REASON_OUTSIDE_WINDOW, false);
        }

        return (true, REASON_EXECUTABLE, emergencyActive && !scheduledActive);
    }

    function _computeCappedAmount(
        uint256 needed,
        uint96 maxPerTx,
        uint256 usdcDebt,
        address borrower
    ) internal view returns (uint256 amount) {
        amount = needed;
        if (maxPerTx < amount) amount = maxPerTx;
        uint256 balance = USDC.balanceOf(borrower);
        if (balance < amount) amount = balance;
        uint256 allowance = USDC.allowance(borrower, address(this));
        if (allowance < amount) amount = allowance;
        if (usdcDebt < amount) amount = usdcDebt;
    }

    function _isInWeeklyWindow(uint32 startSec, uint32 endSec, uint256 ts) internal pure returns (bool) {
        // Calendar arithmetic mapping Unix epoch time to UTC second-of-week (0..604799), not PRNG.
        // slither-disable-next-line weak-prng
        uint256 sec = (ts + MONDAY_OFFSET) % WEEK;
        if (startSec <= endSec) {
            return sec >= startSec && sec <= endSec;
        }
        return sec >= startSec || sec <= endSec;
    }
}
