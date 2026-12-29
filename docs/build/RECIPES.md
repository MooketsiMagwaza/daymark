# Recipes

The usual changes, and every place each one touches. Follow [the design skill](../../.claude/skills/daymark-design/SKILL.md) for anything people see.

## Add an action

1. Add a function to `actions` in `src/scripts/actions.js`. Its name is the `data-action` value.
2. Change records only inside `commit('What happened', db => { … })`. That gives you saving, Undo, and the message.
3. Put `data-action="your-action"` on a component, or add an `item()` to a menu in `src/scripts/dialogs.js`.
4. Test it in `tests/browser.mjs`: do it, check what is stored, undo it.

```js
'priority': (control, value, id) =>
  commit('Marked as high priority', db => { find(db, 'tasks', id).priority = 'high'; }),
```

## Add a field to a record

1. Give it a default and a check in `shape` in `src/scripts/data/workspace.js`. Everything loaded passes through there, so older data still opens.
2. Show it, and add it to the form in `src/scripts/dialogs.js`.
3. Save it in the matching function under `submit` in `src/scripts/actions.js`.
4. Extend the round-trip test in `tests/data.test.mjs`, which writes a workspace to files and reads it back.

## Add a screen

1. Name the route in `src/scripts/core.js`: `routeLabels`, and `mainNav` if it belongs in the bar of places.
2. Add the address to `getStaticPaths()` in `src/pages/[...page].astro`.
3. Draw it in `src/scripts/screens.js`, starting with `pageHeader()`.
4. Write its empty state with `empty()`: what belongs there, how to begin, and a help topic.
5. Add a topic to `src/scripts/help-content.js`, then run `npm run docs:guide`.
6. Add the address to the lists in `tests/system.test.mjs` and `tests/browser.mjs`. They cover header position, sideways scroll, and accessibility.

## Add a component or a value

1. Look for a variant first. Most needs are an option on something in `src/scripts/ui.js`.
2. A new value goes in `src/styles/tokens.css`. Then run `npm run docs:tokens`.
3. Show it on `/design/` in every state, and list it in [Components](../design/COMPONENTS.md).

The design check rejects raw colours, sizes, and durations anywhere else. If it fails, move the value to a token. Do not add an exception.

## Add a page to these docs

1. Write a Markdown file under `docs/`. Start with one `#` title.
2. List it in `src/docs-nav.js`. A test fails if a document is neither listed there nor named as left out.

Links between documents are ordinary relative links, so they work in an editor, in a repository, and here.
