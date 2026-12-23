# ADR 0005 - Wordmark-only masthead and Homebrew-first installation options

Status: Updated for Homebrew-first primary distribution (superseding the earlier Cargo-first / Homebrew-unavailable state).

## Decision

The site header and footer use the **decapod labs** lowercase wordmark with no miniature crab attached. The approved kawaii Decapod mascot remains prominently in the product visuals, and the original mascot SVG remains in the repository assets. This eliminates mismatched repeated small-crab treatments while retaining a single brand identity.

The homepage `#quickstart` installation panel presents **Homebrew** as the first, default, active installation option via `DecapodLabs/homebrew-tap` (macOS Apple Silicon/Intel and Linux ARM64/x86_64), followed by **Darkmatter Brew**, with **Cargo binstall**, **Cargo source**, and **Nix + Cachix** retained as secondary options sharing one code surface and copy button. Switching options updates the visible exact command, source link, status note, and copied text together.

## Commands

Homebrew (primary, default):
```sh
brew install decapodlabs/tap/decapod && decapod init
```

Darkmatter Homebrew (Apple Silicon macOS 14+):
```sh
brew install decapodlabs/tap/darkmatter && darkmatter
```

Memoria Homebrew (macOS Apple Silicon/Intel and Linux ARM64/x86_64):
```sh
brew install decapodlabs/tap/memoria
```

Cargo binstall (secondary):
```sh
cargo binstall decapod && decapod init
```

Cargo source (secondary):
```sh
cargo install decapod --locked && decapod init
```

Nix + Cachix (secondary, requires Nix with flakes):
```sh
nix run nixpkgs#cachix -- use decapod &&
nix profile install github:DecapodLabs/decapod &&
decapod init
```

Cachix's documented `use` action configures the `decapod` binary cache. The upstream Decapod `flake.nix` defines `packages.default`. A binary-cache hit is contingent on the selected store path already existing in that cache; this UI does not claim every platform or candidate is prebuilt. The Nix CLI requirements and any machine-level Nix configuration permissions remain the user's responsibility.

The primary tap repository is `https://github.com/DecapodLabs/homebrew-tap` and the unified docs portal is `https://decapodlabs.ai/docs/decapod/quickstart/`.

## Acceptance

- Header and footer use the clean wordmark without mismatched miniature crab duplicates.
- **Homebrew** (`installHomebrew`) is the first, default, active install option on `#quickstart`, outputting `brew install decapodlabs/tap/decapod && decapod init` and linking `https://github.com/DecapodLabs/homebrew-tap`.
- All five install tabs (`Homebrew`, `Darkmatter Brew`, `Cargo binstall`, `Cargo source`, `Nix + Cachix`) are keyboard accessible and expose `aria-pressed` correctly.
- Copy reads the currently selected tab state, defaulting to the Homebrew command.
- The Nix path configures the named Cachix cache before installing Decapod from its GitHub flake.
- No unsupported assurance claim or pretend validation receipt is added.
