# Neumorphism UI Guide

A reference for applying neumorphism consistently across SkillSwap.

---

## What is Neumorphism?

Neumorphism (soft UI) simulates physical depth on a flat surface using two shadows — one light, one dark — cast from the same light source (top-left). Elements appear to be extruded from or pressed into the background rather than floating above it.

The key rule: the element background must match the page background exactly. The illusion breaks if they differ.

---

## Our Color System

| Token | Value | Use |
|---|---|---|
| `--neu-bg` | `#f0f4f8` | Page + element background (must match) |
| `--neu-shadow-light` | `#ffffff` | Light shadow (top-left) |
| `--neu-shadow-dark` | `#c8d0dc` | Dark shadow (bottom-right) |
| `--primary` | `#2563eb` | Blue — CTAs, active states, links |
| `--primary-light` | `#3b82f6` | Hover state for primary |
| `--primary-dark` | `#1d4ed8` | Pressed state for primary |
| `--accent` | `#84cc16` | Lime — badges, highlights, secondary actions |
| `--accent-light` | `#a3e635` | Hover state for accent |
| `--foreground` | `#1a1a2e` | Body text |
| `--muted-foreground` | `#64748b` | Secondary text, placeholders |

---

## The Three Shadow States

### Flat (raised)
Element sits above the surface. Default resting state for cards and buttons.

```css
box-shadow:
  6px 6px 12px #c8d0dc,
  -6px -6px 12px #ffffff;
```

```jsx
<div className="neu-flat p-6">Card content</div>
```

### Pressed (inset)
Element is pushed into the surface. Use for active/selected states and inputs.

```css
box-shadow:
  inset 4px 4px 8px #c8d0dc,
  inset -4px -4px 8px #ffffff;
```

```jsx
<button className="neu-pressed px-4 py-2">Active tab</button>
<input className="neu-input px-4 py-3 w-full" />
```

### Convex
Raised with a subtle inner highlight. Good for icon containers and avatar rings.

```css
box-shadow:
  6px 6px 12px #c8d0dc,
  -6px -6px 12px #ffffff,
  inset 1px 1px 2px #ffffff,
  inset -1px -1px 2px #c8d0dc;
```

```jsx
<div className="neu-convex p-4">Icon</div>
```

---

## Ready-to-Use Classes

| Class | Description |
|---|---|
| `neu-flat` | Raised card/surface |
| `neu-pressed` | Inset / active surface |
| `neu-convex` | Raised with inner highlight |
| `neu-card` | Card with larger radius |
| `neu-btn` | Ghost pill button (flat) |
| `neu-btn-primary` | Blue filled pill button |
| `neu-btn-accent` | Lime filled pill button |
| `neu-input` | Inset text input |
| `neu-icon` | Circular icon container |

---

## Component Patterns

### Button

```jsx
// Ghost
<button className="neu-btn px-6 py-3 font-medium text-primary">
  Follow
</button>

// Primary action
<button className="neu-btn-primary px-6 py-3 font-semibold">
  Send Message
</button>

// Accent / secondary action
<button className="neu-btn-accent px-6 py-3 font-semibold">
  Swap Skills
</button>
```

### Card

```jsx
<div className="neu-card p-6">
  <h2 className="text-foreground font-semibold">Card Title</h2>
  <p className="text-muted-foreground text-sm mt-1">Supporting text</p>
</div>
```

### Input

```jsx
<input
  className="neu-input px-4 py-3 w-full text-foreground placeholder:text-muted-foreground"
  placeholder="Search skills..."
/>
```

### Icon Button

```jsx
<button className="neu-icon w-12 h-12 text-primary hover:text-primary-dark">
  <SearchIcon size={20} />
</button>
```

### Active / Selected Tab

```jsx
// Active tab uses pressed state
<button className={`px-4 py-2 rounded-full font-medium transition-all ${
  active ? 'neu-pressed text-primary' : 'neu-btn text-muted-foreground'
}`}>
  Posts
</button>
```

### Avatar

```jsx
<div className="neu-convex rounded-full p-1">
  <img className="w-12 h-12 rounded-full object-cover" src={avatarUrl} />
</div>
```

### Badge / Skill Chip

```jsx
// Primary chip
<span className="px-3 py-1 rounded-full text-xs font-medium bg-primary text-white neu-btn-primary">
  React
</span>

// Accent chip
<span className="px-3 py-1 rounded-full text-xs font-medium bg-accent text-foreground">
  Design
</span>

// Ghost chip
<span className="px-3 py-1 rounded-full text-xs font-medium neu-flat text-muted-foreground">
  Photography
</span>
```

---

## Do's and Don'ts

### Do
- Keep element background = `var(--neu-bg)` for ghost/flat elements
- Use subtle border-radius (12px–20px for cards, 9999px for pills)
- Use `--primary` blue for primary actions and focus rings
- Use `--accent` lime sparingly — badges, highlights, one CTA per screen
- Transition between flat → pressed on interaction (`transition: box-shadow 0.15s ease`)
- Use `color-mix()` for colored shadows on filled buttons (keeps them cohesive)

### Don't
- Don't use neumorphism on dark backgrounds — the effect requires a light mid-tone base
- Don't stack neumorphic elements inside each other without visual separation
- Don't use pure white (`#ffffff`) as the element background — it breaks the shadow illusion
- Don't apply heavy shadows on small elements (< 32px) — use lighter values
- Don't use more than 2 accent colors per screen

---

## Shadow Scale Reference

Adjust shadow spread based on element size:

| Element size | Shadow offset | Blur |
|---|---|---|
| Small (icon, chip) | 3px | 6px |
| Medium (button, input) | 4–5px | 8–10px |
| Large (card, panel) | 6–8px | 12–16px |
| Extra large (modal, page section) | 10px | 20px |

---

## Applying to Existing Pages

When updating a page to neumorphism:

1. Replace `bg-white` / `bg-gray-*` with `bg-[var(--neu-bg)]` or just remove (body handles it)
2. Replace `shadow-*` with `neu-flat`, `neu-card`, or `neu-pressed`
3. Replace `border border-gray-*` with the shadow-only approach (no borders needed)
4. Replace `rounded-lg` with `rounded-2xl` or `rounded-3xl` for softer feel
5. Replace button styles with `neu-btn`, `neu-btn-primary`, or `neu-btn-accent`
6. Replace `<input>` styles with `neu-input`
7. Swap active/selected states to `neu-pressed` + `text-primary`
