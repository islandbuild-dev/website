import assert from 'node:assert/strict';
import { test } from 'bun:test';
import { bindMenuDismissal } from '../src/features/landing/components/menu-dismissal';
import { emit } from './helpers/events';

class Element {
  focused = false;

  constructor(private readonly isLink = false) {}

  closest(selector: string) {
    return this.isLink && selector === 'a' ? this : null;
  }

  focus() {
    this.focused = true;
  }
}

class Menu extends Element {
  open = false;
  readonly summary = new Element();
  readonly link = new Element(true);

  contains(target: Element) {
    return [this, this.summary, this.link].includes(target);
  }

  querySelector(selector: string) {
    return selector === 'summary' ? this.summary : null;
  }
}

function bindMenus() {
  const language = new Menu();
  const mobile = new Menu();
  const document = Object.assign(new EventTarget(), {
    defaultView: { Element },
  });
  const cleanup = bindMenuDismissal(
    document as unknown as Document,
    [language, mobile] as unknown as HTMLDetailsElement[],
  );
  return { document, language, mobile, cleanup };
}

test('header menus close on outside clicks and link selection', () => {
  const { document, language, mobile, cleanup } = bindMenus();
  language.open = true;
  emit(document, 'click', { target: language.summary });
  assert.ok(language.open);
  emit(document, 'click', { target: mobile.summary });
  assert.equal(language.open, false);

  language.open = true;
  emit(document, 'click', { target: language.link });
  assert.equal(language.open, false);
  mobile.open = true;
  emit(document, 'click', { target: new Element() });
  assert.equal(mobile.open, false);
  cleanup();
});

test('Escape closes the active header menu, restores focus, and is removed on cleanup', () => {
  const { document, mobile, cleanup } = bindMenus();
  mobile.open = true;
  assert.equal(emit(document, 'keydown', { key: 'Tab' }), false);
  assert.ok(mobile.open);
  assert.equal(emit(document, 'keydown', { key: 'Escape' }), true);
  assert.equal(mobile.open, false);
  assert.ok(mobile.summary.focused);

  cleanup();
  mobile.open = true;
  assert.equal(emit(document, 'keydown', { key: 'Escape' }), false);
  emit(document, 'click', { target: new Element() });
  assert.equal(mobile.open, true);
});
