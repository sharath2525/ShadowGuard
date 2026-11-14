// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ShadowGuard, IMag7SpokeMinimal} from "../../src/ShadowGuard.sol";

interface ISpokeFullFork {
    function supply(uint256 reserveId, uint256 amount, address onBehalfOf) external returns (uint256, uint256);
    function setUsingAsCollateral(uint256 reserveId, bool usingAsCollateral, address onBehalfOf) external;
    function borrow(uint256 reserveId, uint256 amount, address onBehalfOf) external returns (uint256, uint256);
    function setUserPositionManager(address positionManager, bool approve) external;
}

contract ShadowGuardCobaltForkTest is Test {
    address constant MAG7_SPOKE = 0x17905Db0e4A3514467539956c084180616AE7B8D;
    address constant GIVER = 0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08;
    IERC20 constant USDC = IERC20(0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913);
    IERC20 constant AAPLC = IERC20(0xb200000000000000000000C2e324d24d7eEcd1fb);
    address constant AAPLC_WHALE = 0xF5FCB9CDAFcE67d50AfEf298F88E709d2B946BA6;

    uint256 constant AAPLC_RESERVE_ID = 0;
    uint32 constant FRI_18_00 = 410_400;
    uint32 constant MON_01_30 = 5_400;

    ShadowGuard guard;

    function setUp() public {
        string memory rpc = vm.envOr("BASE_RPC_URL", string("https://mainnet.base.org"));
        vm.createSelectFork(rpc);
        guard = new ShadowGuard(MAG7_SPOKE, GIVER, address(USDC));
    }

    function test_CobaltFork_EndToEndWeekendGuardAndRevoke() public {
        assertEq(guard.usdcReserveId(), 7);

        address borrower = makeAddr("forkBorrower");
        address keeper = makeAddr("forkKeeper");

        vm.prank(AAPLC_WHALE);
        require(AAPLC.transfer(borrower, 10e8), "AAPLc transfer failed");
        deal(address(USDC), borrower, 1_500e6);

        // Borrower supplies 10 AAPLc and borrows 2,200 USDC -> HF ~1.26
        vm.startPrank(borrower);
        AAPLC.approve(MAG7_SPOKE, 10e8);
        ISpokeFullFork(MAG7_SPOKE).supply(AAPLC_RESERVE_ID, 10e8, borrower);
        ISpokeFullFork(MAG7_SPOKE).setUsingAsCollateral(AAPLC_RESERVE_ID, true, borrower);
        ISpokeFullFork(MAG7_SPOKE).borrow(guard.usdcReserveId(), 2_200e6, borrower);

        // 3-step onboarding: (1) GIVER auth, (2) bounded USDC approval, (3) setConfig
        ISpokeFullFork(MAG7_SPOKE).setUserPositionManager(GIVER, true);
        USDC.approve(address(guard), 1_500e6);

        // Set weekly window matching current forked timestamp's secOfWeek so it's active right now
        uint32 secNow = uint32((block.timestamp + guard.MONDAY_OFFSET()) % guard.WEEK());
        uint32 winEnd = uint32((uint256(secNow) + 3_600) % guard.WEEK());
        guard.setConfig(true, 300, secNow, winEnd, 0, 0, 1_000e6, 1.45e18, 1.15e18);
        vm.stopPrank();

        (bool ex, uint8 reason, uint256 needed, uint256 execAmt, uint256 curHf, uint256 projHf) = guard.previewRepay(
            borrower
        );
        assertTrue(ex, "preview should be executable");
        assertEq(reason, guard.REASON_EXECUTABLE());
        assertGt(needed, 0);
        assertEq(execAmt, needed);
        assertGe(projHf, 1.45e18);

        console2.log("Fork Current HF  :", curHf);
        console2.log("Fork Needed USDC :", needed);
        console2.log("Fork Proj HF     :", projHf);

        vm.prank(keeper);
        uint256 repaid = guard.executeRepay(borrower);
        assertEq(repaid, execAmt);

        IMag7SpokeMinimal.UserAccountData memory afterData = IMag7SpokeMinimal(MAG7_SPOKE).getUserAccountData(borrower);
        console2.log("Fork Actual HF   :", afterData.healthFactor);

        assertGe(afterData.healthFactor, 1.45e18, "HF did not reach target");
        assertEq(USDC.balanceOf(address(guard)), 0, "INV-1 failed on fork");
        assertEq(USDC.allowance(address(guard), GIVER), 0, "INV-2 failed on fork");

        // 1-Click Full Revoke parity
        vm.startPrank(borrower);
        guard.disable();
        USDC.approve(address(guard), 0);
        ISpokeFullFork(MAG7_SPOKE).setUserPositionManager(GIVER, false);
        vm.stopPrank();

        (bool exAfter, uint8 rAfter, , , , ) = guard.previewRepay(borrower);
        assertFalse(exAfter);
        assertEq(rAfter, guard.REASON_GUARD_DISABLED());
    }
}
