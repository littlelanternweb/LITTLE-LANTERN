const os = require("os");

const cpus = os.cpus();
const singleCpu = cpus && cpus.length > 0
  ? [cpus[0]]
  : [{ model: "Virtual CPU", speed: 2400, times: { user: 0, nice: 0, sys: 0, idle: 0, irq: 0 } }];

os.cpus = () => singleCpu;
if (typeof os.availableParallelism === "function") {
  os.availableParallelism = () => 1;
}
