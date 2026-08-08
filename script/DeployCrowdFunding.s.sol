// SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

import "src/CrowdFunding.sol";
import {Script} from "forge-std/Script.sol";

/**
 * @title DeployCrowdFunding
 * @notice Deployment script for the CrowdFunding contract.
 * @dev Deploys a new CrowdFunding instance using Foundry's broadcast mechanism.
 */
contract DeployCrowdFunding is Script {
    CrowdFunding internal crowdFunding;

    /**
     * @notice Deploys the CrowdFunding contract.
     * @dev Starts transaction broadcasting, deploys a new CrowdFunding contract,
     *      stops broadcasting, and returns the deployed contract instance.
     * @return The newly deployed CrowdFunding contract instance.
     */
    function run() public returns (CrowdFunding) {
        vm.startBroadcast();

        crowdFunding = new CrowdFunding();

        vm.stopBroadcast();

        return crowdFunding;
    }
}
