import { cli, target } from "./test-target.mjs";
const configured = target();
cli(["db", "push", configured.local ? "--local" : "--linked"]);
