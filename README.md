# tree-sitter-capl

Tree-sitter grammar for Vector CAPL (Communication Access Programming Language)
as used in Vector CANoe / CANalyzer. It powers the [Zed CAPL extension](https://github.com/chengysheng/zed-capl),
covering `.can` and `.cin` files.

## Grammar coverage

- `includes { #include "..." }` and `variables { ... }` blocks
- `on ...` event handlers (event names are matched generically, so
  `on message`, `on timer`, `on sysvar`, `on diagResponse`, `on *`, ... all work)
- `testcase` / `testfunction` blocks and user functions (with or without
  explicit return type)
- Declarations: primitive types, `message`/`multiplexed_message`, `timer`/`msTimer`,
  `diagRequest`/`diagResponse`, CAPL class types (`Timer`, `File`, ...),
  `struct`/`enum`, `sysvar*` types, `db*` types, arrays and associative fields
- C-like statements and expressions, casts, `@sysvar::...`, `$signal`,
  `this`, message selectors (`msg.byte(0)`, `msg.Signal.phys`)
- Preprocessor lines: `#include`, `#pragma`, `#if`/`#else`/`#endif`, `#define`

## Development

```sh
tree-sitter generate                      # regenerate src/parser.c after editing grammar.js
tree-sitter test                          # run corpus tests (test/corpus)
tree-sitter test --update                 # refresh expected trees after intentional changes
tree-sitter parse --stat examples/demo.can
node scripts/parse-local.mjs "<dir>"      # parse real .can/.cin files (UTF-8 or GBK)
```

`scripts/parse-local.mjs` writes UTF-8 copies into `local-corpus/` (gitignored)
and fails if any file produces `ERROR` or `MISSING` nodes.

## License

MIT
