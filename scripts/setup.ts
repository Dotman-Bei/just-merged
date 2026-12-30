import { CHAPEL, GRANT, HOME, REGISTRY, SHARED_LABEL } from "./config.ts";
import { type Fly, isMain, openFly } from "./fly.ts";

/** Links ~/app/node to a Node of 22 or later, installing one only if the Sprite has none. */
export const NODE_SCRIPT = `set -e
mkdir -p ${HOME}/data
cd ${HOME}
if [ "$(node -p 'Number(process.versions.node.split(".")[0]) >= 22' 2>/dev/null)" = true ]; then
  ln -sfn "$(node -p process.execPath)" node
elif [ ! -x runtime/bin/node ]; then
  case "$(uname -m)" in x86_64) cpu=x64 ;; *) cpu=arm64 ;; esac
  from=https://nodejs.org/dist/latest-v22.x
  line=$(curl -fsSL $from/SHASUMS256.txt | grep "linux-$cpu.tar.gz$")
  file=\${line##* }
  curl -fsSL -o "$file" "$from/$file"
  echo "$line" | sha256sum -c -
  mkdir -p runtime
  tar -xzf "$file" -C runtime --strip-components=1
  rm "$file"
  ln -sfn runtime/bin/node node
fi
./node --version`;

/** Creates the two Sprites and the one grant between them. Safe to repeat. */
export function setUp(fly: Fly, say: (line: string) => void): void {
  for (const sprite of [CHAPEL, REGISTRY]) {
    if (fly.try("url", sprite.name).code !== 0) {
      fly.must("create", sprite.name, "--label", sprite.label, "--label", SHARED_LABEL, "--idle-timeout", sprite.idle, "--skip-console");
    }
    for (const label of [sprite.label, SHARED_LABEL]) fly.must("labels add", label, sprite.name);
    fly.must("config update", sprite.name, "--idle-timeout", sprite.idle);
    fly.must("spend-limit set", sprite.name, sprite.dollars);
    say(`${sprite.name}: ready, stops at $${sprite.dollars} a month, Node ${fly.mustSh(sprite.name, NODE_SCRIPT, {}, "10m").trim().split("\n").at(-1)}`);
  }
  if (fly.try("grants get", GRANT, "--service", "clerk").code !== 0) {
    fly.must("grants create", GRANT, "--service", "clerk", "--source-label", CHAPEL.label, "--target-label", REGISTRY.label);
  }
  say(`grant: ${CHAPEL.name} may call clerk on ${REGISTRY.name}`);
}

if (isMain(import.meta.url)) setUp(openFly(), console.log);
