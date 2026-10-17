/* A small synchronous React substitute, enough to render this app's
   function components headlessly and drive them like a user.
   Not a general React: no reconciliation, no concurrency. Hook state is
   keyed by position in the tree, and setState re-renders from the root.

   This exists because the sandbox has no npm access, so jsdom and
   react-test-renderer are unavailable. It is good enough to click real
   buttons and assert on real rendered output. */

const FRAGMENT = Symbol("Fragment");

function createRenderer() {
  const hooks = new Map();       // path -> { cells: [], i: 0 }
  let effects = [];              // { key, fn, deps }
  const effectState = new Map(); // path#idx -> { deps, cleanup }
  let rendering = false;
  let dirty = false;
  let rootEl = null;
  let tree = null;
  let currentPath = null;
  let renderCount = 0;

  const areEqual = (a, b) =>
    Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

  function slot() {
    const store = hooks.get(currentPath) || { cells: [], i: 0 };
    hooks.set(currentPath, store);
    return { store, i: store.i++ };
  }

  const React = {
    Fragment: FRAGMENT,
    createElement(type, props, ...children) {
      const p = Object.assign({}, props);
      if (children.length) p.children = children.length === 1 ? children[0] : children;
      return { $$: true, type, props: p, key: props && props.key != null ? String(props.key) : null };
    },
    useState(init) {
      const { store, i } = slot();
      if (!(i in store.cells)) store.cells[i] = typeof init === "function" ? init() : init;
      const path = currentPath;
      const set = (v) => {
        const cur = hooks.get(path).cells[i];
        const next = typeof v === "function" ? v(cur) : v;
        if (Object.is(cur, next)) return;
        hooks.get(path).cells[i] = next;
        schedule();
      };
      return [store.cells[i], set];
    },
    useRef(init) {
      const { store, i } = slot();
      if (!(i in store.cells)) store.cells[i] = { current: init };
      return store.cells[i];
    },
    useMemo(fn, deps) {
      const { store, i } = slot();
      const prev = store.cells[i];
      if (prev && areEqual(prev.deps, deps)) return prev.value;
      const value = fn();
      store.cells[i] = { value, deps };
      return value;
    },
    useCallback(fn, deps) { return React.useMemo(() => fn, deps); },
    useEffect(fn, deps) {
      const { i } = slot();
      effects.push({ key: currentPath + "#" + i, fn, deps });
    },
    useLayoutEffect(fn, deps) { React.useEffect(fn, deps); },
    useImperativeHandle(ref, create) {
      if (ref && typeof ref === "object") ref.current = create();
    },
    forwardRef(fn) {
      const wrapped = (props) => fn(props, props.ref || { current: null });
      wrapped.displayName = fn.name || "ForwardRef";
      return wrapped;
    },
    memo: (fn) => fn,
  };

  function renderNode(el, path) {
    if (el == null || el === false || el === true || el === "") return null;
    if (typeof el === "string" || typeof el === "number") return { text: String(el) };
    if (Array.isArray(el)) {
      return el.map((c, i) => renderNode(c, `${path}/[${(c && c.key) || i}]`)).filter(Boolean);
    }
    if (!el.$$) return null;

    const { type, props } = el;
    if (type === FRAGMENT) return renderNode(props.children, path + "/<>");

    if (typeof type === "function") {
      const name = type.displayName || type.name || "anon";
      const p = `${path}/${name}${el.key != null ? ":" + el.key : ""}`;
      const prevPath = currentPath;
      currentPath = p;
      const store = hooks.get(p) || { cells: [], i: 0 };
      store.i = 0;
      hooks.set(p, store);
      let out;
      try { out = type(props); } finally { currentPath = prevPath; }
      return { component: name, props, child: renderNode(out, p) };
    }

    const p = `${path}/${type}${el.key != null ? ":" + el.key : ""}`;
    return { tag: type, props, child: renderNode(props.children, p) };
  }

  function flushEffects() {
    const queue = effects;
    effects = [];
    for (const e of queue) {
      const prev = effectState.get(e.key);
      if (prev && e.deps && areEqual(prev.deps, e.deps)) continue;
      if (prev && typeof prev.cleanup === "function") {
        try { prev.cleanup(); } catch (err) { /* teardown noise */ }
      }
      let cleanup;
      try { cleanup = e.fn(); }
      catch (err) { throw new Error(`effect threw in ${e.key}: ${err.message}`); }
      effectState.set(e.key, { deps: e.deps, cleanup });
    }
  }

  function doRender() {
    rendering = true;
    let guard = 0;
    do {
      dirty = false;
      effects = [];
      renderCount++;
      tree = renderNode(rootEl, "");
      flushEffects();
    } while (dirty && guard++ < 50);
    if (guard >= 50) throw new Error("render did not settle: state update loop");
    rendering = false;
    return tree;
  }

  function schedule() {
    if (rendering) { dirty = true; return; }
    doRender();
  }

  function walk(node, fn) {
    if (!node) return;
    if (Array.isArray(node)) return node.forEach((n) => walk(n, fn));
    fn(node);
    walk(node.child, fn);
  }

  function textOf(node) {
    let s = "";
    const visit = (n) => {
      if (!n) return;
      if (Array.isArray(n)) return n.forEach(visit);
      if (n.tag === "style") return;         // stylesheet text is not UI copy
      if (n.text) s += n.text + " ";
      visit(n.child);
    };
    visit(node);
    return s;
  }

  return {
    React,
    mount(element) { rootEl = element; return doRender(); },
    rerender: doRender,
    get tree() { return tree; },
    get renders() { return renderCount; },
    text() { return textOf(tree).replace(/\s+/g, " ").trim(); },
    all(tag, pred) {
      const out = [];
      walk(tree, (n) => { if (n.tag === tag && (!pred || pred(n))) out.push(n); });
      return out;
    },
    buttons(pred) { return this.all("button", pred); },
    button(label, opts = {}) {
      const want = String(label).toLowerCase();
      const hits = this.buttons((n) => textOf(n).toLowerCase().includes(want));
      return opts.all ? hits : hits[0] || null;
    },
    click(node, what) {
      if (!node) throw new Error("nothing to click: " + (what || "?"));
      if (node.props.disabled) throw new Error("button is disabled: " + (what || textOf(node).trim()));
      if (typeof node.props.onClick !== "function") throw new Error("no onClick: " + (what || "?"));
      node.props.onClick({ stopPropagation() {}, preventDefault() {}, target: {} });
      if (!rendering) doRender();
    },
    clickText(label) { const b = this.button(label); this.click(b, label); return b; },
    textIn(node) { return textOf(node).replace(/\s+/g, " ").trim(); },
    walk,
  };
}

module.exports = { createRenderer, FRAGMENT };
