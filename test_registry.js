import { UGFClient } from "@tychilabs/ugf-testnet-js";

async function main() {
  const client = new UGFClient();
  try {
    const reg = await client.registry.get();
    console.log("Registry Options:");
    console.log(JSON.stringify(reg, null, 2));
  } catch (e) {
    console.error("Error fetching registry:", e);
  }
}

main();
