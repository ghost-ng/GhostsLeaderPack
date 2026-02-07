// =============================================================================
// Washington Leader Mod - Shell UI Script
// =============================================================================
// This script handles the leader selection screen in the game shell (main menu).
//
// PROBLEM: Custom leaders without 3D models show a generic "unknown leader"
// silhouette (the question mark figure). The game renders this silhouette via
// its 3D engine, which cannot be hidden through JavaScript/CSS DOM manipulation.
//
// SOLUTION: We overlay a custom background image that covers the silhouette,
// then place Washington's 2D portrait on top. This effectively "replaces" the
// silhouette with our custom artwork.
//
// FILES USED:
// - washington_background.png: Full background image that covers the silhouette
// - washington_body_loading.png: Washington's 2D portrait overlay
// =============================================================================

console.log('[GhostsLeaderPack] ========== SHELL.JS LOADING ==========');

// -----------------------------------------------------------------------------
// Asset URLs - These must match the paths in ghosts-leader-pack.modinfo
// -----------------------------------------------------------------------------
const WASHINGTON_IMAGE_URL = 'fs://game/ghostsleaderpack/art/leaders/washington_body_loading.png';
const WASHINGTON_BACKGROUND_URL = 'fs://game/ghostsleaderpack/art/leaders/washington_background.png';

// -----------------------------------------------------------------------------
// State variables
// -----------------------------------------------------------------------------
let washingtonOverlay = null;      // The Washington portrait image element
let backgroundCover = null;        // The background image that covers the silhouette

// -----------------------------------------------------------------------------
// debugZIndexes()
// Logs z-index values of all elements to help find the right layering
// -----------------------------------------------------------------------------
function debugZIndexes() {
    console.log('[GhostsLeaderPack] ========== Z-INDEX DEBUG ==========');

    // Get all elements
    const allElements = document.querySelectorAll('*');
    const zIndexMap = new Map();

    allElements.forEach(el => {
        const style = window.getComputedStyle(el);
        const zIndex = style.zIndex;
        const position = style.position;

        // Only log elements with explicit z-index (not 'auto')
        if (zIndex !== 'auto' && position !== 'static') {
            const tagName = el.tagName.toLowerCase();
            const id = el.id ? `#${el.id}` : '';
            const classes = el.className ? `.${el.className.toString().split(' ').join('.')}` : '';
            const identifier = `${tagName}${id}${classes}`.substring(0, 60);

            if (!zIndexMap.has(zIndex)) {
                zIndexMap.set(zIndex, []);
            }
            zIndexMap.get(zIndex).push(identifier);
        }
    });

    // Sort by z-index and log
    const sortedKeys = Array.from(zIndexMap.keys()).sort((a, b) => parseInt(a) - parseInt(b));
    sortedKeys.forEach(zIndex => {
        const elements = zIndexMap.get(zIndex);
        console.log(`[GhostsLeaderPack] z-index ${zIndex}: ${elements.length} element(s)`);
        elements.slice(0, 5).forEach(el => {
            console.log(`[GhostsLeaderPack]   - ${el}`);
        });
        if (elements.length > 5) {
            console.log(`[GhostsLeaderPack]   ... and ${elements.length - 5} more`);
        }
    });

    console.log('[GhostsLeaderPack] ========== END Z-INDEX DEBUG ==========');
}

// -----------------------------------------------------------------------------
// removeWashingtonOverlay()
// Cleans up the Washington portrait and background cover
// Called when: switching leaders, leaving the screen, or navigating away
// -----------------------------------------------------------------------------
function removeWashingtonOverlay() {
    if (washingtonOverlay) {
        washingtonOverlay.remove();
        washingtonOverlay = null;
    }
    if (backgroundCover) {
        backgroundCover.remove();
        backgroundCover = null;
    }
}

// -----------------------------------------------------------------------------
// createWashingtonOverlay()
// Creates the background cover and Washington portrait overlay
// Using negative z-index (-1) to place behind UI elements but still visible
// This approach covers the 3D silhouette while keeping all UI interactive
// -----------------------------------------------------------------------------
function createWashingtonOverlay() {
    // Always clean up existing elements first
    removeWashingtonOverlay();

    // -------------------------------------------------------------------------
    // BACKGROUND COVER
    // Full-screen background image to cover the silhouette
    // z-index -1: Behind all UI elements but visible on screen
    // -------------------------------------------------------------------------
    backgroundCover = document.createElement('div');
    backgroundCover.id = 'washington-background-cover';
    backgroundCover.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background-image: url("${WASHINGTON_BACKGROUND_URL}");
        background-size: cover;
        background-position: center;
        background-repeat: no-repeat;
        pointer-events: none;
        z-index: -1;
    `;
    document.body.appendChild(backgroundCover);

    // -------------------------------------------------------------------------
    // WASHINGTON PORTRAIT OVERLAY
    // Positioned on the right side where the leader model appears
    // z-index -1: Same layer as background, using CSS stacking order
    // -------------------------------------------------------------------------
    washingtonOverlay = document.createElement('div');
    washingtonOverlay.id = 'washington-overlay';
    washingtonOverlay.style.cssText = `
        position: fixed;
        right: 10%;
        bottom: 0;
        width: 45vw;
        height: 100vh;
        background-image: url("${WASHINGTON_IMAGE_URL}");
        background-size: contain;
        background-position: right bottom;
        background-repeat: no-repeat;
        pointer-events: none;
        z-index: -1;
    `;
    document.body.appendChild(washingtonOverlay);

    console.log('[GhostsLeaderPack] Washington overlay created (z-index: -1, behind UI)');
}

// -----------------------------------------------------------------------------
// checkAndCleanup()
// Monitors for screen transitions and cleans up overlays when leaving
// the leader selection screen (e.g., going back to main menu)
// -----------------------------------------------------------------------------
function checkAndCleanup() {
    // Look for leader-select screen elements
    const leaderSelect = document.querySelector('fxs-leader-select, [class*="leader-select"]');

    // If we have overlays but no leader select screen, clean up
    if (!leaderSelect && washingtonOverlay) {
        console.log('[GhostsLeaderPack] Left leader select screen - cleaning up overlays');
        removeWashingtonOverlay();
    }
}

// -----------------------------------------------------------------------------
// Screen change detection
// Multiple methods to ensure cleanup happens on navigation
// -----------------------------------------------------------------------------

// Periodic check every 500ms as a fallback
setInterval(checkAndCleanup, 500);

// Listen for browser-style navigation events
window.addEventListener('popstate', () => setTimeout(checkAndCleanup, 100));
window.addEventListener('hashchange', () => setTimeout(checkAndCleanup, 100));

// -----------------------------------------------------------------------------
// LeaderSelectModelManager patching
// We import the game's leader model manager and patch its methods to:
// 1. Show our custom overlay when Washington is selected
// 2. Clean up when Washington is deselected or hidden
// -----------------------------------------------------------------------------
import('/core/ui/shell/leader-select/leader-select-model-manager.chunk.js')
    .then(module => {
        console.log('[GhostsLeaderPack] LeaderSelectModelManager import succeeded');
        const LeaderSelectModelManager = module.L;

        if (!LeaderSelectModelManager) {
            console.error('[GhostsLeaderPack] LeaderSelectModelManager is null/undefined');
            return;
        }

        // ---------------------------------------------------------------------
        // Configure modelMap for Washington
        // Setting alpha and scale to 0 attempts to minimize the silhouette,
        // though the background cover is our primary solution
        // ---------------------------------------------------------------------
        LeaderSelectModelManager.modelMap = {
            ...(LeaderSelectModelManager.modelMap || {}),
            LEADER_WASHINGTON: {
                model: "LEADER_FALLBACK_SHELL_ASSET",
                alpha: 0,
                scale: 0,
            },
        };

        // ---------------------------------------------------------------------
        // Patch showLeaderModels()
        // Called when a leader is selected in the picker
        // ---------------------------------------------------------------------
        if (LeaderSelectModelManager.showLeaderModels) {
            const originalShowLeaderModels = LeaderSelectModelManager.showLeaderModels.bind(LeaderSelectModelManager);

            LeaderSelectModelManager.showLeaderModels = function(leaderId) {
                console.log('[GhostsLeaderPack] showLeaderModels called:', leaderId);

                // Clean up any existing overlay first
                removeWashingtonOverlay();

                if (leaderId === 'LEADER_WASHINGTON') {
                    // Create our custom background + portrait overlay
                    createWashingtonOverlay();
                }

                // Always call original to maintain game functionality
                originalShowLeaderModels(leaderId);
            };
            console.log('[GhostsLeaderPack] showLeaderModels patched');
        }

        // ---------------------------------------------------------------------
        // Patch hideLeaderModels()
        // Called when leaving the leader selection or hiding the model
        // ---------------------------------------------------------------------
        if (LeaderSelectModelManager.hideLeaderModels) {
            const originalHide = LeaderSelectModelManager.hideLeaderModels.bind(LeaderSelectModelManager);
            LeaderSelectModelManager.hideLeaderModels = function() {
                console.log('[GhostsLeaderPack] hideLeaderModels called');
                removeWashingtonOverlay();
                originalHide();
            };
            console.log('[GhostsLeaderPack] hideLeaderModels patched');
        }

        console.log('[GhostsLeaderPack] Setup complete');
    })
    .catch(err => {
        console.error('[GhostsLeaderPack] LeaderSelectModelManager import failed:', err.message);
    });

console.log('[GhostsLeaderPack] ========== SHELL.JS LOADED ==========');
