import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { spawn } from "node:child_process";
import { once } from "node:events";

import mongoose from "mongoose";

function executable() {
  if (process.env.MONGOD_BIN) return process.env.MONGOD_BIN;
  const root = path.join(
    process.env.ProgramFiles || "C:/Program Files",
    "MongoDB",
    "Server",
  );
  if (process.platform === "win32" && fs.existsSync(root)) {
    for (const v of fs
      .readdirSync(root)
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))) {
      const bin = path.join(root, v, "bin", "mongod.exe");
      if (fs.existsSync(bin)) return bin;
    }
  }
  return "mongod";
}
export async function startReplica(dir, persistent = false) {
  const sock = net.createServer().listen(0, "127.0.0.1");
  await once(sock, "listening");
  const port = persistent ? 27028 : sock.address().port;
  await new Promise((resolve) => sock.close(resolve));
  const host = "127.0.0.1:" + port;
  const uri = "mongodb://" + host + "/maryam";
  const db = spawn(
    executable(),
    [
      "--port",
      String(port),
      "--dbpath",
      path.resolve(dir),
      "--bind_ip",
      "127.0.0.1",
      "--replSet",
      "mh",
      "--oplogSize",
      "50",
    ],
    { windowsHide: true, stdio: ["ignore", "pipe", "inherit"] },
  );
  await once(db, "spawn");
  let tail = "";
  db.stdout.on("data", (chunk) => {
    tail = (tail + chunk).slice(-2000);
  });
  const client = new mongoose.mongo.MongoClient(
    uri + "?directConnection=true",
    { serverSelectionTimeoutMS: 10000 },
  );
  const stop = async () => {
    if (db.exitCode === null && db.signalCode === null) {
      const closed = once(db, "exit");
      if (persistent) {
        const shutdown = new mongoose.mongo.MongoClient(
          uri + "?directConnection=true",
          { serverSelectionTimeoutMS: 2000 },
        );
        try {
          const admin = shutdown.db("admin");
          if ((await admin.command({ serverStatus: 1 })).pid === db.pid) {
            await admin.command({ shutdown: 1, force: true, timeoutSecs: 1 });
          }
        } catch {
          // MongoDB closes the connection during shutdown.
        } finally {
          await shutdown.close();
        }
        const timer = setTimeout(() => db.kill(), 15000);
        await closed;
        clearTimeout(timer);
        return;
      }
      db.kill();
      await closed;
    }
  };
  try {
    await client.connect();
    const admin = client.db("admin");
    if ((await admin.command({ serverStatus: 1 })).pid !== db.pid)
      throw Error("Unexpected MongoDB process");
    const hello = await admin.command({ hello: 1 });
    if (!hello.setName)
      await admin.command({
        replSetInitiate: { _id: "mh", members: [{ _id: 0, host }] },
      });
    return { uri: uri + "?replicaSet=mh", stop };
  } catch (e) {
    console.error(tail);
    await stop();
    throw e;
  } finally {
    await client.close();
  }
}
