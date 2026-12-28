/**
 * Tree-sitter grammar for Vector CAPL (Communication Access Programming
 * Language) as used in Vector CANoe / CANalyzer 12.
 */

const PREC = {
  ASSIGNMENT: 1,
  CONDITIONAL: 2,
  LOGICAL_OR: 3,
  LOGICAL_AND: 4,
  BITWISE_OR: 5,
  BITWISE_XOR: 6,
  BITWISE_AND: 7,
  EQUALITY: 8,
  RELATIONAL: 9,
  SHIFT: 10,
  ADDITIVE: 11,
  MULTIPLICATIVE: 12,
  CAST: 13,
  UNARY: 14,
  POSTFIX: 15,
  CALL: 16,
};

const ASSIGNMENT_OPERATORS = ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='];

const BINARY_OPERATORS = [
  ['||', PREC.LOGICAL_OR],
  ['&&', PREC.LOGICAL_AND],
  ['|', PREC.BITWISE_OR],
  ['^', PREC.BITWISE_XOR],
  ['&', PREC.BITWISE_AND],
  ['==', PREC.EQUALITY],
  ['!=', PREC.EQUALITY],
  ['<', PREC.RELATIONAL],
  ['>', PREC.RELATIONAL],
  ['<=', PREC.RELATIONAL],
  ['>=', PREC.RELATIONAL],
  ['<<', PREC.SHIFT],
  ['>>', PREC.SHIFT],
  ['+', PREC.ADDITIVE],
  ['-', PREC.ADDITIVE],
  ['*', PREC.MULTIPLICATIVE],
  ['/', PREC.MULTIPLICATIVE],
  ['%', PREC.MULTIPLICATIVE],
];

const MESSAGE_LIKE_KEYWORDS = [
  'message',
  'multiplexed_message',
  'linMessage',
  'linFrame',
  'vanMessage',
  'mostMessage',
  'mostAmsMessage',
  'mostRawMessage',
  'gmlanMessage',
  'a664Message',
];

module.exports = grammar({
  name: 'capl',

  extras: $ => [/\s/, $.line_comment, $.block_comment],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat($._item),

    _item: $ => choice(
      $.includes_block,
      $.variables_block,
      $.event_handler,
      $.testcase,
      $.testfunction,
      $.function_definition,
      $.preproc_directive,
    ),

    // -------------------------------------------------------------- blocks

    includes_block: $ => seq(
      'includes',
      '{',
      repeat(choice($.preproc_include, $.preproc_directive)),
      '}',
    ),

    variables_block: $ => seq(
      'variables',
      '{',
      repeat(choice(
        $.declaration,
        $.struct_definition,
        $.enum_definition,
        $.preproc_directive,
      )),
      '}',
    ),

    // -------------------------------------------------------------- events

    event_handler: $ => seq(
      field('header', $.event_header),
      field('body', $.compound_statement),
    ),

    event_header: $ => seq(
      'on',
      field('event_type', $.event_type),
      optional(field('argument', $.event_argument)),
    ),

    event_type: $ => choice($.identifier, alias('*', $.wildcard)),

    event_argument: $ => repeat1(choice(
      $.identifier,
      $.number,
      $.string_literal,
      $.char_literal,
      '::', '.', '|', '*', '(', ')', '[', ']', '$', '@',
    )),

    // ---------------------------------------------------------- test cases

    testcase: $ => seq(
      'testcase',
      field('name', $.identifier),
      field('parameters', $.parameter_list),
      field('body', $.compound_statement),
    ),

    testfunction: $ => seq(
      'testfunction',
      field('name', $.identifier),
      field('parameters', $.parameter_list),
      field('body', $.compound_statement),
    ),

    // ----------------------------------------------------------- functions

    function_definition: $ => seq(
      optional(field('return_type', choice($.type_specifier, $.void_type))),
      field('name', $.identifier),
      field('parameters', $.parameter_list),
      field('body', $.compound_statement),
    ),

    void_type: $ => choice('void', 'Void', 'VOID'),

    parameter_list: $ => seq(
      '(',
      optional(seq(
        $.parameter,
        repeat(seq(',', $.parameter)),
        optional(','),
      )),
      ')',
    ),

    parameter: $ => seq(
      field('type', $.type_specifier),
      optional(seq(
        optional('*'),
        field('name', $.identifier),
        repeat($.array_suffix),
      )),
    ),

    // -------------------------------------------------------- declarations

    declaration: $ => seq(
      optional('stack'),
      optional('const'),
      field('type', $.type_specifier),
      field('declarators', $.declarator_list),
      ';',
    ),

    declarator_list: $ => seq($.declarator, repeat(seq(',', $.declarator))),

    declarator: $ => seq(
      optional('*'),
      field('name', $.identifier),
      repeat($.array_suffix),
      optional(choice(
        seq('=', field('value', $.initializer)),
        field('arguments', $.argument_list),
      )),
    ),

    array_suffix: $ => seq(
      '[',
      optional(choice(
        field('size', $._expression),
        seq(
          field('key_type', $.associative_key_type),
          optional(seq(',', field('size', $._expression))),
        ),
      )),
      ']',
    ),

    associative_key_type: $ => seq(
      choice($.primitive_type, $.enum_type),
      optional(seq('[', ']')),
    ),

    initializer: $ => choice($._expression, $.initializer_list),

    initializer_list: $ => seq(
      '{',
      optional(seq(
        $._initializer_item,
        repeat(seq(',', $._initializer_item)),
        optional(','),
      )),
      '}',
    ),

    _initializer_item: $ => choice($._expression, $.selector_designator, $.initializer_list),

    selector_designator: $ => seq(
      field('selector', $.selector_keyword),
      field('arguments', $.argument_list),
      '=',
      field('value', $.initializer),
    ),

    // --------------------------------------------------------------- types

    type_specifier: $ => choice(
      $._simple_type_specifier,
      $.array_type_specifier,
    ),

    _simple_type_specifier: $ => choice(
      $.primitive_type,
      $.class_type,
      $.timer_type,
      $.message_like_type,
      $.diag_message_type,
      $.struct_type,
      $.enum_type,
      $.sysvar_type,
      $.db_type,
    ),

    // e.g. `char[30] s[char[]]` (associative field with a fixed-size char array value type)
    array_type_specifier: $ => seq($._simple_type_specifier, repeat1($.array_suffix)),

    primitive_type: $ => choice(
      'byte', 'word', 'dword', 'qword', 'int', 'long', 'int64', 'char', 'float', 'double',
    ),

    selector_keyword: $ => choice(
      'byte', 'word', 'dword', 'qword', 'int', 'long', 'char', 'float', 'double',
    ),

    class_type: $ => choice(
      'Timer', 'MsTimer', 'File', 'file', 'TcpSocket', 'UdpSocket',
      'TestCheck', 'TestStimulus',
    ),

    timer_type: $ => choice('timer', 'msTimer', 'mstimer', 'MSTIMER'),

    message_like_type: $ => seq(
      choice(...MESSAGE_LIKE_KEYWORDS),
      field('name', $.message_name),
    ),

    message_name: $ => choice(
      $.message_id,
      $.symbol_path,
      alias('*', $.wildcard),
    ),

    message_id: $ => token(choice(
      seq(/0[xX][0-9a-fA-F]+/, optional(/[xX]/)),
      seq(/[0-9]+/, optional(/[xX]/)),
    )),

    diag_message_type: $ => seq(
      choice('diagRequest', 'diagResponse', 'DiagRequest', 'DiagResponse'),
      field('qualifier', choice($.symbol_path, $.string_literal, $.this_expression)),
    ),

    struct_type: $ => seq('struct', field('name', $.identifier)),
    enum_type: $ => seq('enum', field('name', $.identifier)),

    sysvar_type: $ => choice(
      'sysvar', 'sysvarInt', 'sysvarFloat', 'sysvarString',
      'sysvarIntArray', 'sysvarFloatArray', 'sysvarData',
    ),

    db_type: $ => choice('dbMsg', 'dbMessage', 'dbNode', 'dbPdu', 'dbFrFrame', 'dbFrPdu'),

    struct_definition: $ => seq(
      'struct',
      optional(field('name', $.identifier)),
      field('body', $.field_declaration_list),
      optional(field('declarators', $.declarator_list)),
      ';',
    ),

    field_declaration_list: $ => seq(
      '{',
      repeat(choice($.declaration, $.struct_definition, $.enum_definition, $.preproc_directive)),
      '}',
    ),

    enum_definition: $ => seq(
      'enum',
      optional(field('name', $.identifier)),
      field('body', $.enumerator_list),
      optional(field('declarators', $.declarator_list)),
      ';',
    ),

    enumerator_list: $ => seq(
      '{',
      optional(seq($.enumerator, repeat(seq(',', $.enumerator)), optional(','))),
      '}',
    ),

    enumerator: $ => seq(
      field('name', $.identifier),
      optional(seq('=', optional('-'), choice($.number, $.identifier))),
    ),

    // ---------------------------------------------------------- statements

    compound_statement: $ => seq('{', repeat($._statement), '}'),

    _statement: $ => choice(
      $.compound_statement,
      $.declaration,
      $.struct_definition,
      $.enum_definition,
      $.expression_statement,
      $.if_statement,
      $.for_statement,
      $.while_statement,
      $.do_statement,
      $.switch_statement,
      $.break_statement,
      $.continue_statement,
      $.return_statement,
      $.case_statement,
      $.default_statement,
      $.preproc_directive,
    ),

    expression_statement: $ => seq(optional($._expression), ';'),

    if_statement: $ => prec.right(seq(
      'if',
      '(',
      field('condition', $._expression),
      ')',
      field('consequence', $._statement),
      optional(seq('else', field('alternative', $._statement))),
    )),

    for_statement: $ => seq(
      'for',
      '(',
      field('initializer', choice($.declaration, seq(optional($._expression), ';'))),
      optional(field('condition', $._expression)),
      ';',
      optional(field('update', $._expression)),
      ')',
      field('body', $._statement),
    ),

    while_statement: $ => seq(
      'while',
      '(',
      field('condition', $._expression),
      ')',
      field('body', $._statement),
    ),

    do_statement: $ => seq(
      'do',
      field('body', $._statement),
      'while',
      '(',
      field('condition', $._expression),
      ')',
      ';',
    ),

    switch_statement: $ => seq(
      'switch',
      '(',
      field('condition', $._expression),
      ')',
      field('body', $.compound_statement),
    ),

    break_statement: $ => seq('break', ';'),
    continue_statement: $ => seq('continue', ';'),
    return_statement: $ => seq('return', optional($._expression), ';'),
    case_statement: $ => seq('case', field('value', $._expression), ':'),
    default_statement: $ => seq('default', ':'),

    // --------------------------------------------------------- expressions

    _expression: $ => choice(
      $.assignment_expression,
      $.conditional_expression,
      $.binary_expression,
      $.unary_expression,
      $.update_expression,
      $.cast_expression,
      $.call_expression,
      $.field_expression,
      $.subscript_expression,
      $.parenthesized_expression,
      $.identifier,
      $.qualified_name,
      $.this_expression,
      $.sysvar_reference,
      $.signal_reference,
      $.number,
      $.string_literal,
      $.char_literal,
    ),

    assignment_expression: $ => prec.right(PREC.ASSIGNMENT, seq(
      field('left', $._expression),
      field('operator', choice(...ASSIGNMENT_OPERATORS)),
      field('right', $._expression),
    )),

    conditional_expression: $ => prec.right(PREC.CONDITIONAL, seq(
      field('condition', $._expression),
      '?',
      field('consequence', $._expression),
      ':',
      field('alternative', $._expression),
    )),

    binary_expression: $ => choice(
      ...BINARY_OPERATORS.map(([operator, precedence]) => prec.left(precedence, seq(
        field('left', $._expression),
        field('operator', operator),
        field('right', $._expression),
      ))),
    ),

    unary_expression: $ => prec(PREC.UNARY, seq(
      field('operator', choice('!', '~', '-', '+', '++', '--')),
      field('argument', $._expression),
    )),

    update_expression: $ => prec.left(PREC.POSTFIX, seq(
      field('argument', $._expression),
      field('operator', choice('++', '--')),
    )),

    cast_expression: $ => prec(PREC.CAST, seq(
      '(',
      field('type', $.type_specifier),
      ')',
      field('value', $._expression),
    )),

    call_expression: $ => prec(PREC.CALL, seq(
      field('function', $._expression),
      field('arguments', $.argument_list),
    )),

    argument_list: $ => seq(
      '(',
      optional(seq($._expression, repeat(seq(',', $._expression)), optional(','))),
      ')',
    ),

    field_expression: $ => prec(PREC.POSTFIX, seq(
      field('argument', $._expression),
      '.',
      field('field', $.field_name),
    )),

    field_name: $ => choice($.identifier, $.selector_keyword),

    subscript_expression: $ => prec(PREC.POSTFIX, seq(
      field('argument', $._expression),
      '[',
      field('index', $._expression),
      ']',
    )),

    parenthesized_expression: $ => seq('(', $._expression, ')'),

    qualified_name: $ => seq($.identifier, repeat1(seq('::', $.identifier))),

    scoped_identifier: $ => seq($.identifier, repeat(seq('::', $.identifier))),

    symbol_path: $ => seq(
      $.identifier,
      repeat(seq(choice('::', '.'), choice($.identifier, $.message_id))),
    ),

    this_expression: $ => 'this',

    sysvar_reference: $ => seq('@', choice($.this_expression, $.scoped_identifier)),

    signal_reference: $ => seq('$', choice($.this_expression, $.scoped_identifier)),

    // ------------------------------------------------------- literals, etc.

    // CAPL allows escaping a symbolic identifier with a leading backtick,
    // e.g. `@sysvar::`TestCase::ALL` or `` @`TestCase::TG0 ``.
    identifier: $ => /`?[a-zA-Z_][a-zA-Z0-9_]*/,

    number: $ => token(choice(
      /0[xX][0-9a-fA-F]+[xX]?[uUlL]*/,
      /0[bB][01]+[uUlL]*/,
      /[0-9]+\.[0-9]*([eE][+-]?[0-9]+)?[fFlL]?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?[fFlL]?/,
      /[0-9]+[eE][+-]?[0-9]+[fFlL]?/,
      /[0-9]+[xX]?[uUlLfF]*/,
    )),

    string_literal: $ => token(/"(\\.|[^"\\\r\n])*"/),
    char_literal: $ => token(/'(\\.|[^'\\\r\n])*'/),

    line_comment: $ => token(seq('//', /[^\r\n]*/)),
    block_comment: $ => token(seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/')),

    preproc_include: $ => seq($.preproc_include_directive, $.string_literal),
    preproc_include_directive: $ => token(prec(1, /#[ \t]*include/)),
    preproc_directive: $ => token(/#[ \t]*[a-zA-Z_][a-zA-Z0-9_]*[^\r\n]*/),
  },
});
