// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console2} from "forge-std/Script.sol";
import {ShadowGuard} from "../src/ShadowGuard.sol";

contract DeployShadowGuard is Script {
    address constant MAG7_SPOKE = 0x17905Db0e4A3514467539956c084180616AE7B8D;
    address constant GIVER_POSITION_MANAGER = 0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08;
    address constant BASE_USDC = 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913;

    function run() external returns (ShadowGuard deployed) {
        uint256 deployerKey = vm.envOr("DEPLOYER_PRIVATE_KEY", uint256(0));
        if (deployerKey != 0) {
            vm.startBroadcast(deployerKey);
        } else {
            vm.startBroadcast();
        }
        deployed = new ShadowGuard(MAG7_SPOKE, GIVER_POSITION_MANAGER, BASE_USDC);
        vm.stopBroadcast();

        console2.log("ShadowGuard deployed at :", address(deployed));
        console2.log("usdcReserveId          :", deployed.usdcReserveId());
    }
}
