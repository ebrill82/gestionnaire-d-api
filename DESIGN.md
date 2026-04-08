# Design System: API Vault Pro

> Based on [Supabase's](https://supabase.com) design language — dark-mode-native developer platform with emerald green accents.

## 1. Visual Theme & Atmosphere

API Vault Pro is a dark-mode-native developer platform inspired by Supabase's design philosophy. The interface feels like a premium code editor — deep black backgrounds (`#0a0a0a`, `#171717`) with emerald green accents (`#3ecf8e`) that signal the brand identity without overwhelming the interface.

The design prioritizes **depth through borders** rather than shadows. A sophisticated border hierarchy (`#1e1e1e` → `#2e2e2e` → `#363636`) creates visual separation on dark backgrounds where traditional shadows are invisible.

Typography uses Inter/Geist at weight 400 (regular) for most text, with weight 500 reserved for interactive elements. Hero text uses large sizes (up to 8rem) with tight line-height (1.0) to create dense, impactful headlines.

**Key Characteristics:**
- Dark-mode native: `#0a0a0a` page background, `#171717` card surfaces
- Emerald green brand accent (`#3ecf8e`) used sparingly for identity markers
- No box-shadows — depth comes from border color hierarchy
- Pill-shaped buttons (9999px radius) for primary CTAs
- Inter font family with Geist Mono for code
- Monospace uppercase labels (code-label class) for technical markers

## 2. Color Palette & Roles

### Brand
- **Brand Green** (`#3ecf8e`): Primary brand color, logo dot, accent borders, status indicators
- **Brand Hover** (`#00c573`): Interactive green for links and hover states

### Dark Theme (Primary)
- **Void Black** (`#0a0a0a`): Page background, deepest surface
- **Surface Dark** (`#171717`): Card backgrounds, panel surfaces
- **Button Black** (`#0f0f0f`): Primary button backgrounds, input fields
- **Subtle Surface** (`#1c1c1c`): Hover backgrounds, secondary surfaces

### Border Hierarchy (Dark)
- **Border Subtle** (`#1e1e1e`): Section dividers, footer borders
- **Border Default** (`#2e2e2e`): Card borders, tab borders, input borders
- **Border Prominent** (`rgba(255,255,255,0.15)`): Prominent elements, hover states
- **Brand Border** (`rgba(62,207,142,0.3)`): Brand-highlighted elements, active states

### Text (Dark)
- **Primary** (`#fafafa`): Headings, primary text, button text on dark
- **Secondary** (`#ededed`): Body text, descriptions
- **Muted** (`#a1a1a1`): Secondary descriptions, metadata
- **Faint** (`#898989`): Labels, footnotes, tertiary text

### Light Theme (Secondary)
- **Background** (`#ffffff`): Page background
- **Surface** (`#ffffff`): Card surfaces
- **Muted** (`#f5f5f5`): Hover backgrounds
- **Text** (`#171717`): Primary text
- **Border** (`#e5e5e5`): Card borders, dividers

## 3. Typography Rules

### Font Families
- **Primary**: `Inter`, `Geist`, system-ui, -apple-system, sans-serif
- **Monospace**: `JetBrains Mono`, `Geist Mono`, `Fira Code`, monospace

### Hierarchy
| Role | Font | Size | Weight | Line Height | Notes |
|------|------|------|--------|-------------|-------|
| Display Hero | Inter | 4.5-8rem | 400 | 1.00 | Maximum density |
| Section Heading | Inter | 2.25-3rem | 400 | 1.10 | Tight leading |
| Card Title | Inter | 0.94rem | 400 | 1.40 | Normal weight |
| Body | Inter | 0.875rem | 400 | 1.50 | Standard text |
| Nav Link | Inter | 0.875rem | 500 | 1.00 | Medium weight for interactive |
| Button | Inter | 0.875rem | 500 | 1.00 | Medium weight |
| Caption | Inter | 0.75rem | 400 | 1.33 | Labels, metadata |
| Code Label | JetBrains Mono | 0.75rem | 400 | 1.33 | Uppercase, tracked |

### Principles
- **Weight restraint**: Use 400 for everything, 500 only for buttons and nav
- **1.00 hero line-height**: The defining typographic gesture
- **Monospace as ritual**: Code labels in uppercase for developer-context markers

## 4. Component Stylings

### Buttons
- **Primary Pill**: `bg-[#fafafa] text-[#0a0a0a] rounded-full` — white on dark
- **Secondary Pill**: `bg-[#0f0f0f] text-[#fafafa] border border-[#2e2e2e] rounded-full` — dark ghost
- **Ghost**: `text-[#898989] hover:text-[#fafafa] hover:bg-[#1c1c1c]` — minimal

### Cards
- Background: `bg-[#171717]` or `bg-[#171717]/80`
- Border: `border-[#2e2e2e]`
- Hover: `hover:border-[#3ecf8e]/30`
- No shadows — borders define edges
- Radius: `rounded-lg` (0.5rem)

### Badges
- Code label style: `font-mono text-xs uppercase tracking-wider rounded-full border`
- Brand badge: `bg-[#3ecf8e]/15 text-[#3ecf8e] border-[#3ecf8e]/30`

### Inputs
- Background: `bg-[#0f0f0f]`
- Border: `border-[#2e2e2e]`
- Focus: `focus:border-[#3ecf8e]/50 focus:ring-[#3ecf8e]/20`
- Text: `text-[#fafafa] placeholder:text-[#898989]`

### Navigation
- Header: `border-b border-[#1e1e1e] bg-[#0a0a0a]/80 backdrop-blur-xl`
- Nav items: `text-[#898989] hover:text-[#fafafa] hover:bg-[#1c1c1c]`
- Active: `text-[#fafafa] bg-[#1c1c1c] border border-[#2e2e2e]`
- Logo: Green dot (`size-2 rounded-full bg-[#3ecf8e]`) + text

### Code Blocks
- Background: `bg-[#0d1117]`
- Border: `border-[#2e2e2e]`
- Terminal dots: `bg-[#ff5f57]`, `bg-[#febc2e]`, `bg-[#28c840]`
- Code text: `text-[#ededed]`

## 5. Layout Principles

### Spacing
- Header height: `h-12` (3rem)
- Footer height: `h-12` (3rem)
- Section padding: `py-24 sm:py-32`
- Content max-width: `max-w-6xl` (landing), `max-w-7xl` (app)
- Card gap: `gap-4`

### Grid
- Features: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`
- Pricing: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`
- IBM section: `grid-cols-1 lg:grid-cols-2`

## 6. Depth & Elevation

| Level | Treatment | Use |
|-------|-----------|-----|
| Flat | Border `#2e2e2e` | Default cards, containers |
| Hover | Border `#3ecf8e/30` | Interactive hover states |
| Active | Border `#3ecf8e/30` + bg | Active navigation |
| Focus | `border-[#3ecf8e]/50` + `ring-[#3ecf8e]/20` | Input focus states |
| Brand | `#3ecf8e` bg | Brand identity elements |

**No shadows are used.** Depth is communicated entirely through border color differences.

## 7. Responsive Behavior

### Breakpoints
- Mobile-first: base styles → `sm:` (640px) → `md:` (768px) → `lg:` (1024px) → `xl:` (1280px)
- Navigation collapses to Sheet at `lg:` breakpoint

### Touch Targets
- Minimum 44px for all interactive elements
- Pill buttons maintain full height

## 8. Animations

- **Page transitions**: `opacity: 0→1, y: 8→0` over 250ms with ease `[0.25, 0.46, 0.45, 0.94]`
- **Stagger**: 60-80ms delay between sibling elements
- **Hover**: Subtle `y: -4` lift on cards (200ms)
- **Scroll reveal**: `opacity: 0→1, y: 24→0` on viewport entry (600ms)
- **No opacity: 1 initial states** — all animations start from opacity: 0

## 9. Utility Classes

- `.code-label`: Monospace uppercase labels (`font-mono text-xs uppercase tracking-wider`)
- `.pill`: Full pill shape (`border-radius: 9999px`)
- `.custom-scrollbar`: Thin 6px scrollbar with transparent track
- `.focus-ring-brand`: Green focus ring (`outline: 2px solid #3ecf8e`)
