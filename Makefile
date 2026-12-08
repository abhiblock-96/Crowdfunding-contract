include .env

build:; forge build

deploy:; forge script script/DeployCrowdFunding.s.sol --rpc-url $(SEPOLIA_RPC_URL) --account testaccount --broadcast --verify --etherscan-api-key $(ETHERSCAN_API_KEY)

unit:; forge test --match-path test/unit/CrowdFundingUnit.t.sol

fuzz:; forge test --match-path test/fuzz/CrowdFundingFuzz.t.sol
