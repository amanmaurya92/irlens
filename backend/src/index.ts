import { createIRLensServer } from "./app.js";

const PORT = Number(process.env.PORT ?? 8080);

const { server, capabilities } = await createIRLensServer();

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[IRLens API] listening on http://0.0.0.0:${PORT}`);
  console.log(
    `[IRLens API] compiler=${capabilities.binary} available=${capabilities.available} version="${capabilities.version}" clangir=${capabilities.clangIrSupported}`
  );
});
