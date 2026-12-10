// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ShadowGuard} from "./ShadowGuard.sol";

interface AutomationCompatibleInterface {
    function checkUpkeep(bytes calldata checkData) external returns (bool upkeepNeeded, bytes memory performData);
    function performUpkeep(bytes calldata performData) external;
}

/**
 * @title ShadowGuardAutomationAdapter
 * @notice EXPERIMENTAL / QUARANTINED — NOT DEPLOYED TO BASE MAINNET.
 * @custom:security QUARANTINED: Excluded from production scope (DeployShadowGuard.s.sol deploys core ShadowGuard.sol only).
 *      Known audit blockers: unregisterBorrower(address) lacks caller authorization (griefing vector), and checkUpkeep scans linearly.
 * @notice Decentralized Chainlink Automation (Keeper) adapter for ShadowGuard.
 * @dev Wraps ShadowGuard to evaluate multiple registered borrowers offchain via checkUpkeep
 *      and trigger permissionless executeRepay on behalf of borrowers whose health factor
 *      breaches target/emergency levels during active windows.
 */
contract ShadowGuardAutomationAdapter is AutomationCompatibleInterface {
    ShadowGuard public immutable shadowGuard;

    address[] private _monitoredBorrowers;
    mapping(address => bool) private _isMonitored;

    event BorrowerRegistered(address indexed borrower);
    event BorrowerUnregistered(address indexed borrower);
    event UpkeepExecuted(address indexed borrower, bool success);

    constructor(address _shadowGuard) {
        require(_shadowGuard != address(0), "zero address");
        shadowGuard = ShadowGuard(_shadowGuard);
    }

    function registerBorrower(address borrower) external {
        require(borrower != address(0), "zero address");
        require(!_isMonitored[borrower], "already registered");
        _isMonitored[borrower] = true;
        _monitoredBorrowers.push(borrower);
        emit BorrowerRegistered(borrower);
    }

    function unregisterBorrower(address borrower) external {
        require(_isMonitored[borrower], "not registered");
        _isMonitored[borrower] = false;

        uint256 len = _monitoredBorrowers.length;
        for (uint256 i = 0; i < len; i++) {
            if (_monitoredBorrowers[i] == borrower) {
                _monitoredBorrowers[i] = _monitoredBorrowers[len - 1];
                _monitoredBorrowers.pop();
                break;
            }
        }
        emit BorrowerUnregistered(borrower);
    }

    function getMonitoredBorrowers() external view returns (address[] memory) {
        return _monitoredBorrowers;
    }

    function isBorrowerMonitored(address borrower) external view returns (bool) {
        return _isMonitored[borrower];
    }

    /**
     * @notice Chainlink Automation offchain worker check function.
     * @param checkData Optional abi-encoded list of specific borrowers to check.
     *                  If empty, checks the first N registered borrowers.
     */
    function checkUpkeep(bytes calldata checkData)
        external
        view
        override
        returns (bool upkeepNeeded, bytes memory performData)
    {
        address[] memory targets;
        if (checkData.length >= 32) {
            targets = abi.decode(checkData, (address[]));
        } else {
            targets = _monitoredBorrowers;
        }

        uint256 maxBatch = 10;
        address[] memory executable = new address[](targets.length > maxBatch ? maxBatch : targets.length);
        uint256 count = 0;

        for (uint256 i = 0; i < targets.length && count < maxBatch; i++) {
            address b = targets[i];
            (bool canExec,,,,,) = shadowGuard.previewRepay(b);
            if (canExec) {
                executable[count] = b;
                count++;
            }
        }

        if (count > 0) {
            address[] memory result = new address[](count);
            for (uint256 j = 0; j < count; j++) {
                result[j] = executable[j];
            }
            return (true, abi.encode(result));
        }

        return (false, "");
    }

    /**
     * @notice Chainlink Automation onchain execution function.
     * @param performData Abi-encoded list of borrowers ready for defensive repayment.
     */
    function performUpkeep(bytes calldata performData) external override {
        address[] memory targets = abi.decode(performData, (address[]));
        require(targets.length > 0, "empty targets");

        for (uint256 i = 0; i < targets.length; i++) {
            address b = targets[i];
            // Permissionlessly execute repay on ShadowGuard
            try shadowGuard.executeRepay(b) {
                emit UpkeepExecuted(b, true);
            } catch {
                emit UpkeepExecuted(b, false);
            }
        }
    }
}
