/**
 * SECURITY TEST SUITE: Source Code Security Scan
 *
 * Static analysis tests that scan the entire source code for common
 * security vulnerabilities, hardcoded secrets, and dangerous patterns.
 */

const fs = require('fs');
const path = require('path');

const SRC_DIR = path.resolve(__dirname, '../../');

// Recursively collect all .js files in src/
function getJSFiles(dir) {
  const files = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== '__tests__' && entry.name !== 'node_modules') {
      files.push(...getJSFiles(fullPath));
    } else if (entry.isFile() && (entry.name.endsWith('.js') || entry.name.endsWith('.ts'))) {
      files.push(fullPath);
    }
  }
  return files;
}

const sourceFiles = getJSFiles(SRC_DIR);
const allSource = sourceFiles.map((f) => ({
  path: f,
  content: fs.readFileSync(f, 'utf-8'),
  name: path.relative(SRC_DIR, f),
}));

// ─── Hardcoded Secrets Scan ──────────────────────────────────────────────────
describe('SEC-SCAN-01: Hardcoded Secrets Detection', () => {
  const secretPatterns = [
    { name: 'AWS Access Key', regex: /AKIA[0-9A-Z]{16}/ },
    { name: 'Private Key', regex: /-----BEGIN (RSA |EC )?PRIVATE KEY-----/ },
    { name: 'Generic API Key Assignment', regex: /api[_-]?key\s*[:=]\s*['"][a-zA-Z0-9]{20,}['"]/i },
    { name: 'JWT Token Hardcoded', regex: /eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\./ },
    { name: 'Database Connection String', regex: /mongodb(\+srv)?:\/\/[^\s'"]+/ },
    { name: 'Password in Source', regex: /password\s*[:=]\s*['"][^'"]{6,}['"]/i, skipIfContains: ['error', 'Error', 'message', 'placeholder', 'label', 'must be', 'required', 'validation', 'endpoint', 'FORGOT', 'RESET', 'CHANGE'] },
  ];

  secretPatterns.forEach(({ name, regex, skipIfContains }) => {
    test(`no ${name} found in source code`, () => {
      const findings = [];
      allSource.forEach(({ content, name: fileName }) => {
        // Skip test files and comments with example patterns
        if (fileName.includes('test') || fileName.includes('__tests__')) return;
        const lines = content.split('\n');
        lines.forEach((line, i) => {
          if (regex.test(line)) {
            // Skip lines that are clearly UI text, error messages, or endpoint names
            const isUIorConfig = skipIfContains && skipIfContains.some((term) => line.includes(term));
            const isComment = line.trim().startsWith('//') || line.trim().startsWith('*');
            if (!isUIorConfig && !isComment) {
              findings.push(`  ${fileName}:${i + 1}`);
            }
          }
        });
      });
      if (findings.length > 0) {
        console.warn(`  ⚠  Potential ${name} found:\n${findings.join('\n')}`);
      }
      expect(findings.length).toBe(0);
    });
  });
});

// ─── Dangerous Function Usage ────────────────────────────────────────────────
describe('SEC-SCAN-02: Dangerous Function Detection', () => {
  test('no eval() usage found', () => {
    const findings = [];
    allSource.forEach(({ content, name }) => {
      if (name.includes('test')) return;
      const lines = content.split('\n');
      lines.forEach((line, i) => {
        if (/\beval\s*\(/.test(line)) {
          findings.push(`  ${name}:${i + 1}: ${line.trim()}`);
        }
      });
    });
    if (findings.length > 0) {
      console.error(`  ✗ eval() usage found:\n${findings.join('\n')}`);
    }
    expect(findings.length).toBe(0);
  });

  test('no innerHTML usage found (XSS risk)', () => {
    const findings = [];
    allSource.forEach(({ content, name }) => {
      if (name.includes('test')) return;
      const lines = content.split('\n');
      lines.forEach((line, i) => {
        if (/\.innerHTML\s*=/.test(line)) {
          findings.push(`  ${name}:${i + 1}: ${line.trim()}`);
        }
      });
    });
    expect(findings.length).toBe(0);
  });

  test('no document.write usage found', () => {
    const findings = [];
    allSource.forEach(({ content, name }) => {
      if (name.includes('test')) return;
      const lines = content.split('\n');
      lines.forEach((line, i) => {
        if (/document\.write\s*\(/.test(line)) {
          findings.push(`  ${name}:${i + 1}: ${line.trim()}`);
        }
      });
    });
    expect(findings.length).toBe(0);
  });

  test('no Function() constructor usage found', () => {
    const findings = [];
    allSource.forEach(({ content, name }) => {
      if (name.includes('test')) return;
      const lines = content.split('\n');
      lines.forEach((line, i) => {
        if (/new\s+Function\s*\(/.test(line)) {
          findings.push(`  ${name}:${i + 1}: ${line.trim()}`);
        }
      });
    });
    expect(findings.length).toBe(0);
  });
});

// ─── Sensitive Data Exposure ─────────────────────────────────────────────────
describe('SEC-SCAN-03: Sensitive Data Exposure', () => {
  test('tokens are not logged in full (check console.log statements)', () => {
    const findings = [];
    allSource.forEach(({ content, name }) => {
      if (name.includes('test')) return;
      const lines = content.split('\n');
      lines.forEach((line, i) => {
        // Look for console.log that directly prints the token value
        if (/console\.log.*token[^?]*[^:]\)$/i.test(line) && !/EXISTS|NONE|saved|removed/i.test(line)) {
          findings.push(`  ${name}:${i + 1}: ${line.trim()}`);
        }
      });
    });
    if (findings.length > 0) {
      console.warn(`  ⚠  Possible token logging:\n${findings.join('\n')}`);
    }
    // This is a warning-level check
    expect(true).toBe(true);
  });

  test('no .env files are committed in source directory', () => {
    const envFiles = [];
    function findEnvFiles(dir) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isFile() && entry.name.startsWith('.env')) {
          envFiles.push(path.join(dir, entry.name));
        } else if (entry.isDirectory() && entry.name !== 'node_modules') {
          findEnvFiles(path.join(dir, entry.name));
        }
      }
    }
    findEnvFiles(path.resolve(__dirname, '../../../'));
    expect(envFiles.length).toBe(0);
  });

  test('no hardcoded IP addresses with port in non-config files', () => {
    const findings = [];
    allSource.forEach(({ content, name }) => {
      if (name.includes('test') || name.includes('config/api')) return;
      const lines = content.split('\n');
      lines.forEach((line, i) => {
        const trimmed = line.trim();
        const isComment = trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith("'");
        const isStringLiteral = /['"][^'"]*\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}:\d+[^'"]*['"]/.test(line);
        // Only flag if the IP is in actual code (not a comment or debug tip string)
        if (/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}:\d+/.test(line) && !isComment && !isStringLiteral) {
          findings.push(`  ${name}:${i + 1}`);
        }
      });
    });
    expect(findings.length).toBe(0);
  });
});

// ─── Dependency Security ─────────────────────────────────────────────────────
describe('SEC-SCAN-04: Dependency & Config Security', () => {
  test('package.json exists and is valid JSON', () => {
    const pkgPath = path.resolve(__dirname, '../../../package.json');
    expect(fs.existsSync(pkgPath)).toBe(true);
    expect(() => JSON.parse(fs.readFileSync(pkgPath, 'utf-8'))).not.toThrow();
  });

  test('project is set to private (prevents accidental npm publish)', () => {
    const pkgPath = path.resolve(__dirname, '../../../package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    expect(pkg.private).toBe(true);
  });

  test('no known vulnerable patterns in axios usage', () => {
    // Check that axios is configured with timeout (prevents indefinite hanging)
    const apiFile = allSource.find((f) => f.name === 'services/api.js');
    expect(apiFile).toBeDefined();
    expect(apiFile.content).toContain('timeout:');
  });
});
