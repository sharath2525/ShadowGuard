// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "openzeppelin-contracts/contracts/token/ERC20/IERC20.sol";

interface IMag7SpokeGate2 {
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
    function isPositionManagerActive(address positionManager) external view returns (bool);
    function isPositionManager(address user, address positionManager) external view returns (bool);
    function setUserPositionManager(address positionManager, bool approve) external;
    function supply(uint256 reserveId, uint256 amount, address onBehalfOf) external returns (uint256, uint256);
    function setUsingAsCollateral(uint256 reserveId, bool usingAsCollateral, address onBehalfOf) external;
    function borrow(uint256 reserveId, uint256 amount, address onBehalfOf) external returns (uint256, uint256);
    function getUserAccountData(address user) external view returns (UserAccountData memory);
    function getUserTotalDebt(uint256 reserveId, address user) external view returns (uint256);
}

interface IGiverGate2 {
    function isSpokeRegistered(address spoke) external view returns (bool);
    function repayOnBehalfOf(
        address spoke,
        uint256 reserveId,
        uint256 amount,
        address onBehalfOf
    ) external returns (uint256, uint256);
}

contract MockGuardCaller {
    function executeRepay(
        IERC20 usdc,
        IGiverGate2 giver,
        address spoke,
        uint256 usdcReserveId,
        uint256 amount,
        address borrower
    ) external returns (uint256 sharesRepaid, uint256 assetsRepaid) {
        require(usdc.transferFrom(borrower, address(this), amount), "pull failed");
        usdc.approve(address(giver), amount);
        (sharesRepaid, assetsRepaid) = giver.repayOnBehalfOf(spoke, usdcReserveId, amount, borrower);
        usdc.approve(address(giver), 0);
    }
}

contract Gate2GiverSmokeTest is Test {
    IMag7SpokeGate2 constant SPOKE = IMag7SpokeGate2(0x17905Db0e4A3514467539956c084180616AE7B8D);
    IGiverGate2 constant GIVER = IGiverGate2(0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08);
    IERC20 constant USDC = IERC20(0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913);
    IERC20 constant AAPLC = IERC20(0xb200000000000000000000C2e324d24d7eEcd1fb);

    // Aerodrome AAPLc/USDC pool holds liquid AAPLc on Base (verified in Gate 3)
    address constant AAPLC_WHALE = 0xF5FCB9CDAFcE67d50AfEf298F88E709d2B946BA6;

    uint256 constant AAPLC_RESERVE_ID = 0;
    uint256 constant USDC_RESERVE_ID = 7;

    function setUp() public {
        string memory rpc = vm.envOr("BASE_RPC_URL", string("https://mainnet.base.org"));
        vm.createSelectFork(rpc);
    }

    function test_Gate2_GiverRepayOnBehalfOf_CobaltFork() public {
        assertTrue(SPOKE.isPositionManagerActive(address(GIVER)), "GIVER not active on SPOKE");
        assertTrue(GIVER.isSpokeRegistered(address(SPOKE)), "SPOKE not registered on GIVER");

        address borrower = makeAddr("borrower");

        // Fund borrower with 10 AAPLc (~$3,564) from live pool + 500 USDC for later partial repay
        vm.prank(AAPLC_WHALE);
        require(AAPLC.transfer(borrower, 10e8), "AAPLc transfer failed");
        deal(address(USDC), borrower, 500e6);

        vm.startPrank(borrower);
        AAPLC.approve(address(SPOKE), 10e8);
        SPOKE.supply(AAPLC_RESERVE_ID, 10e8, borrower);
        SPOKE.setUsingAsCollateral(AAPLC_RESERVE_ID, true, borrower);

        // Borrow 2,200 USDC (~61.7% LTV vs 78% CF -> HF ~1.26)
        SPOKE.borrow(USDC_RESERVE_ID, 2_200e6, borrower);

        // Authorize GIVER as position manager for borrower
        SPOKE.setUserPositionManager(address(GIVER), true);
        assertTrue(SPOKE.isPositionManager(borrower, address(GIVER)), "GIVER not approved by borrower");

        MockGuardCaller mockCaller = new MockGuardCaller();
        USDC.approve(address(mockCaller), 500e6);
        vm.stopPrank();

        IMag7SpokeGate2.UserAccountData memory beforeData = SPOKE.getUserAccountData(borrower);
        uint256 debtBefore = SPOKE.getUserTotalDebt(USDC_RESERVE_ID, borrower);

        console2.log("Before HF   :", beforeData.healthFactor);
        console2.log("Before Debt :", debtBefore);
        console2.log("BorrowCount :", beforeData.borrowCount);

        uint256 gasStart = gasleft();
        (, uint256 assetsRepaid) = mockCaller.executeRepay(USDC, GIVER, address(SPOKE), USDC_RESERVE_ID, 300e6, borrower);
        uint256 gasUsed = gasStart - gasleft();

        IMag7SpokeGate2.UserAccountData memory afterData = SPOKE.getUserAccountData(borrower);
        uint256 debtAfter = SPOKE.getUserTotalDebt(USDC_RESERVE_ID, borrower);

        console2.log("Repaid USDC :", assetsRepaid);
        console2.log("After HF    :", afterData.healthFactor);
        console2.log("After Debt  :", debtAfter);
        console2.log("Gas Used    :", gasUsed);

        assertEq(assetsRepaid, 300e6, "unexpected repay amount");
        assertLt(debtAfter, debtBefore, "debt did not decrease");
        assertGt(afterData.healthFactor, beforeData.healthFactor, "HF did not increase");
        assertEq(USDC.balanceOf(address(mockCaller)), 0, "residual USDC left in caller");
    }
}
