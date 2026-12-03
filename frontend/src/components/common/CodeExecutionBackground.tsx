import React from 'react';
import { Box } from '@mui/material';

export const CodeExecutionBackground: React.FC = () => {
  const javaStream = `// RBG Technologies Engine - Java 17 Spring Boot
@SpringBootTest @AutoConfigureMockMvc
public class ExecutionEngineStream {
  @Autowired private ClusterNodeManager cluster;
  @Autowired private CryptoProvider crypto;

  @Test
  public void runParallelWorkers() {
    ExecutorService pool = Executors.newVirtualThreadPerTaskExecutor();
    IntStream.range(0, 5000).forEach(i -> pool.submit(() -> {
      SecurityContext ctx = crypto.generateContext("AUTH_TOKEN_" + i);
      assertThat(ctx.isVerified()).isTrue();
    }));
    log.info("✓ [PASS] Spring Security Filter Chain Initialized: 200 OK");
  }

  @Async
  public CompletableFuture<SyncResult> dispatchBatchJobs() {
    return CompletableFuture.supplyAsync(() -> database.syncAllNodes());
  }
}
[JVM] GC(42) Pause Young (Normal) (G1 Evacuation Pause) 14M->2M(128M) 1.282ms
[INFO] Hibernate: select b1_0.id,b1_0.name,b1_0.active from rbg_batches b1_0
[INFO] HikariPool-1 - Connection pool initialized with 32 connections`;

  const playwrightStream = `import { test, expect } from '@playwright/test';

test.describe('RBG E2E Matrix Automation Suite', () => {
  test('Parallel Browser Cluster Execution', async ({ page, context }) => {
    await page.goto('https://portal.rbgtechnologies.com');
    await expect(page).toHaveTitle(/RBG Technologies/);

    const [req, resp] = await Promise.all([
      page.waitForResponse(r => r.url().includes('/api/v2/auth')),
      page.locator('#auth-submit').click()
    ]);

    expect(resp.status()).toBe(200);
    const payload = await resp.json();
    await expect(page.locator('.app-dashboard')).toBeVisible({ timeout: 5000 });
  });

  test('Realtime Grade Calculation & WebSocket Stream', async ({ request }) => {
    const res = await request.post('/api/exams/evaluate', { data: { studentId: 1042 } });
    expect(res.ok()).toBeTruthy();
  });
});

[16/16] [chromium] › e2e/auth.spec.ts:14:5 ... PASS (240ms)
[16/16] [firefox]  › e2e/batches.spec.ts:28:5 ... PASS (310ms)
[16/16] [webkit]   › e2e/dashboard.spec.ts:42:5 ... PASS (190ms)`;

  const terminalStream = `0x7FFF5BE9A000: 48 83 EC 28 48 8B 05 91 2E 20 00 48 85 C0 74 12
0x7FFF5BE9A010: E8 67 01 00 00 48 89 C3 48 83 C4 28 48 89 D8 C3
[STREAM] 127.0.0.1 - - [11/Sep/2026:17:42:01 +0530] "POST /api/v1/auth/login HTTP/2.0" 200 482
[STREAM] 127.0.0.1 - - [11/Sep/2026:17:42:02 +0530] "GET /api/v1/students?page=0&size=20 HTTP/2.0" 200 1289
[STREAM] 127.0.0.1 - - [11/Sep/2026:17:42:03 +0530] "GET /api/v1/dashboard/summary HTTP/2.0" 200 892
[SYNC-DAEMON] Batch synchronization heartbeat: 200 nodes active (latency: 1.4ms)
[DOCKER] Container rbg-backend-prod [HEALTHY] memory: 284MB/2048MB cpu: 3.2%
[PLAYWRIGHT-RUNNER] Thread pool 4 workers initialized across 8 cores
[TEST-EXEC] 48/48 specifications completed without errors in 3.42s`;

  const devopsStream = `>> pipeline: build-test-deploy:v4.19
> git checkout origin/main (commit b79df20: "Optimize batch fee sync")
> docker build -t rbg-cloud/runtime:latest --platform linux/amd64 .
[BUILD] Step 4/12: RUN mvn -B clean package -DskipTests=false
[MAVEN] Compiling 184 source files to /app/target/classes
[MAVEN] Running com.rbg.sms.StudentServiceIntegrationTest
[MAVEN] Tests run: 124, Failures: 0, Errors: 0, Skipped: 0
[DOCKER] Successfully tagged rbg-cloud/runtime:latest
[K8S] deployment.apps/rbg-core-api rolled out successfully
[HEALTHCHECK] HTTP GET http://localhost:8080/actuator/health => {"status":"UP"}
>> ALL MATRIX NODES SYNCHRONIZED (latency 0.8ms)`;

  return (
    <Box
      sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 1,
        // Increased transparency & unreadable text filter while animation stays crisp and alive
        opacity: 0.18,
        filter: 'blur(2.2px)',
        userSelect: 'none',
      }}
    >
      {/* Full-Page Edge-to-Edge Dense Streaming Matrix Columns */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(2, 1fr)',
            sm: 'repeat(3, 1fr)',
            md: 'repeat(5, 1fr)',
            lg: 'repeat(7, 1fr)',
          },
          gap: { xs: 1.5, md: 2 },
          width: '100%',
          height: '100%',
          px: 1,
          boxSizing: 'border-box',
        }}
      >
        {/* Column 1: Java Execution (Scroll Up) */}
        <Box
          sx={{
            fontFamily: '"Fira Code", "JetBrains Mono", Consolas, monospace',
            fontSize: '0.68rem',
            lineHeight: 1.45,
            letterSpacing: '0.02em',
            animation: 'streamScrollUp1 34s linear infinite',
            whiteSpace: 'pre',
            '@keyframes streamScrollUp1': {
              '0%': { transform: 'translateY(0%)' },
              '100%': { transform: 'translateY(-50%)' },
            },
          }}
        >
          <Box sx={{ color: '#818cf8' }}>{javaStream}</Box>
          <Box sx={{ color: '#38bdf8' }}>{playwrightStream}</Box>
          <Box sx={{ color: '#818cf8' }}>{javaStream}</Box>
          <Box sx={{ color: '#38bdf8' }}>{playwrightStream}</Box>
        </Box>

        {/* Column 2: Playwright TypeScript (Scroll Down) */}
        <Box
          sx={{
            fontFamily: '"Fira Code", "JetBrains Mono", Consolas, monospace',
            fontSize: '0.68rem',
            lineHeight: 1.45,
            letterSpacing: '0.02em',
            animation: 'streamScrollDown2 40s linear infinite',
            whiteSpace: 'pre',
            '@keyframes streamScrollDown2': {
              '0%': { transform: 'translateY(-50%)' },
              '100%': { transform: 'translateY(0%)' },
            },
          }}
        >
          <Box sx={{ color: '#c084fc' }}>{playwrightStream}</Box>
          <Box sx={{ color: '#34d399' }}>{terminalStream}</Box>
          <Box sx={{ color: '#c084fc' }}>{playwrightStream}</Box>
          <Box sx={{ color: '#34d399' }}>{terminalStream}</Box>
        </Box>

        {/* Column 3: Terminal & Bytecode Logs (Scroll Up) */}
        <Box
          sx={{
            fontFamily: '"Fira Code", "JetBrains Mono", Consolas, monospace',
            fontSize: '0.68rem',
            lineHeight: 1.45,
            letterSpacing: '0.02em',
            animation: 'streamScrollUp3 36s linear infinite',
            whiteSpace: 'pre',
            '@keyframes streamScrollUp3': {
              '0%': { transform: 'translateY(0%)' },
              '100%': { transform: 'translateY(-50%)' },
            },
          }}
        >
          <Box sx={{ color: '#34d399' }}>{terminalStream}</Box>
          <Box sx={{ color: '#38bdf8' }}>{devopsStream}</Box>
          <Box sx={{ color: '#34d399' }}>{terminalStream}</Box>
          <Box sx={{ color: '#38bdf8' }}>{devopsStream}</Box>
        </Box>

        {/* Column 4: Parallel Playwright Workers (Scroll Down) */}
        <Box
          sx={{
            fontFamily: '"Fira Code", "JetBrains Mono", Consolas, monospace',
            fontSize: '0.68rem',
            lineHeight: 1.45,
            letterSpacing: '0.02em',
            animation: 'streamScrollDown4 42s linear infinite',
            whiteSpace: 'pre',
            display: { xs: 'none', sm: 'block' },
            '@keyframes streamScrollDown4': {
              '0%': { transform: 'translateY(-50%)' },
              '100%': { transform: 'translateY(0%)' },
            },
          }}
        >
          <Box sx={{ color: '#38bdf8' }}>{playwrightStream}</Box>
          <Box sx={{ color: '#fbbf24' }}>{javaStream}</Box>
          <Box sx={{ color: '#38bdf8' }}>{playwrightStream}</Box>
          <Box sx={{ color: '#fbbf24' }}>{javaStream}</Box>
        </Box>

        {/* Column 5: Cluster Execution & DevOps (Scroll Up) */}
        <Box
          sx={{
            fontFamily: '"Fira Code", "JetBrains Mono", Consolas, monospace',
            fontSize: '0.68rem',
            lineHeight: 1.45,
            letterSpacing: '0.02em',
            animation: 'streamScrollUp5 38s linear infinite',
            whiteSpace: 'pre',
            display: { xs: 'none', md: 'block' },
            '@keyframes streamScrollUp5': {
              '0%': { transform: 'translateY(0%)' },
              '100%': { transform: 'translateY(-50%)' },
            },
          }}
        >
          <Box sx={{ color: '#f43f5e' }}>{terminalStream}</Box>
          <Box sx={{ color: '#a855f7' }}>{devopsStream}</Box>
          <Box sx={{ color: '#f43f5e' }}>{terminalStream}</Box>
          <Box sx={{ color: '#a855f7' }}>{devopsStream}</Box>
        </Box>

        {/* Column 6: Async Reactive Streams (Scroll Down) */}
        <Box
          sx={{
            fontFamily: '"Fira Code", "JetBrains Mono", Consolas, monospace',
            fontSize: '0.68rem',
            lineHeight: 1.45,
            letterSpacing: '0.02em',
            animation: 'streamScrollDown6 46s linear infinite',
            whiteSpace: 'pre',
            display: { xs: 'none', lg: 'block' },
            '@keyframes streamScrollDown6': {
              '0%': { transform: 'translateY(-50%)' },
              '100%': { transform: 'translateY(0%)' },
            },
          }}
        >
          <Box sx={{ color: '#06b6d4' }}>{javaStream}</Box>
          <Box sx={{ color: '#10b981' }}>{playwrightStream}</Box>
          <Box sx={{ color: '#06b6d4' }}>{javaStream}</Box>
          <Box sx={{ color: '#10b981' }}>{playwrightStream}</Box>
        </Box>

        {/* Column 7: Cloud Node Sync (Scroll Up) */}
        <Box
          sx={{
            fontFamily: '"Fira Code", "JetBrains Mono", Consolas, monospace',
            fontSize: '0.68rem',
            lineHeight: 1.45,
            letterSpacing: '0.02em',
            animation: 'streamScrollUp7 32s linear infinite',
            whiteSpace: 'pre',
            display: { xs: 'none', lg: 'block' },
            '@keyframes streamScrollUp7': {
              '0%': { transform: 'translateY(0%)' },
              '100%': { transform: 'translateY(-50%)' },
            },
          }}
        >
          <Box sx={{ color: '#818cf8' }}>{devopsStream}</Box>
          <Box sx={{ color: '#ec4899' }}>{terminalStream}</Box>
          <Box sx={{ color: '#818cf8' }}>{devopsStream}</Box>
          <Box sx={{ color: '#ec4899' }}>{terminalStream}</Box>
        </Box>
      </Box>

      {/* Subtle Matrix Ambient Vignette Texture */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to bottom, rgba(6, 9, 19, 0.45) 0%, transparent 50%, rgba(6, 9, 19, 0.75) 100%)',
          pointerEvents: 'none',
        }}
      />
    </Box>
  );
};
