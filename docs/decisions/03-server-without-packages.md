# 3. A server without packages

**Decided:** Node and the SQLite that comes with it. Accounts, roles, files, and live changes are ordinary code in `server/`.

A small team should be able to run it for years without looking at it. Nothing to install also means nothing to patch on a Sunday. [The engine](../product/ENGINE.md) has measurements of how far this goes.

**The price:** one server, one file. Past a few hundred people at once it needs another design, and that is not who it is for.
