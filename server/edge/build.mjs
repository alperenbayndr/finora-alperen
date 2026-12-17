import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
const versions = JSON.parse(readFileSync("package.json", "utf8")).dependencies;
const cloud = resolve("server/generated/cloud");
const wasm = readFileSync(cloud + "/query_compiler_bg.wasm").toString("base64");
await build({
  stdin: {
    contents: `
 import express from "express"
 import {app,errors} from "./server/src/app"
 app.use(errors)
 const edge=express()
 edge.disable("x-powered-by")
 edge.use("/finora-api",app)
 edge.listen(3000)
 `,
    resolveDir: process.cwd(),
  },
  banner: {
    js: `import { Buffer } from "node:buffer"; import process from "node:process";
 const finoraEnvironment={NODE_ENV:"production",DATABASE_URL:Deno.env.get("SUPABASE_DB_URL"),JWT_SECRET:Deno.env.get("FINORA_SECRET"),APP_ORIGIN:Deno.env.get("FINORA_ORIGIN"),COINGECKO_API_KEY:Deno.env.get("FINORA_CG"),OPENROUTER_API_KEY:Deno.env.get("OPENROUTER_API_KEY")};`,
  },
  outfile: ".local/edge/index.js",
  platform: "neutral",
  format: "esm",
  bundle: true,
  define: { "process.env": "finoraEnvironment" },
  plugins: [
    {
      name: "deno",
      setup(b) {
        b.onResolve({ filter: /^@prisma\/client$/ }, () => ({
          path: cloud + "/wasm.js",
        }));
        b.onResolve(
          { filter: /^#wasm-compiler-loader$|^dotenv\/config$|models\/db$/ },
          (args) => ({ path: args.path, namespace: "edge" }),
        );
        b.onLoad({ filter: /.*/, namespace: "edge" }, (args) => ({
          resolveDir: process.cwd(),
          contents:
            args.path === "dotenv/config"
              ? `
`
              : args.path.startsWith("#")
                ? `export default {default:new WebAssembly.Module(Buffer.from("${wasm}","base64"))}`
                : `
 import { PrismaClient } from "@prisma/client"
 import { PrismaPg } from "@prisma/adapter-pg"
 export const db=new PrismaClient({adapter:new PrismaPg({connectionString:Deno.env.get("SUPABASE_DB_URL"),max:2,idleTimeoutMillis:8000},{schema:"finora"})})
 `,
        }));
        b.onResolve({ filter: /^[^./]/ }, ({ path }) =>
          versions[path]
            ? { path: "npm:" + path + "@" + versions[path], external: true }
            : path.startsWith("node:")
              ? { path, external: true }
              : undefined,
        );
      },
    },
  ],
});
