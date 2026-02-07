// Washington Leader Mod - Game UI Script
// Handles diplomacy screens with static 2D image overlay

import { L as LeaderModelManager } from '/base-standard/ui/diplomacy/diplomacy-manager.js';

const WASHINGTON_IMAGE_URL = 'fs://game/ghostsleaderpack/art/leaders/washington_body_loading.png';
const LEADER_TYPE = 'LEADER_WASHINGTON';

// Hide 3D model for Washington by setting alpha to 0
LeaderModelManager.modelMap = {
    ...(LeaderModelManager.modelMap || {}),
    LEADER_WASHINGTON: {
        model: "LEADER_FALLBACK_GAME_ASSET",
        alpha: 0,
        scale: 0,
    },
};

// Track overlays for left/right positions
let washingtonOverlayLeft = null;
let washingtonOverlayRight = null;

function createOverlay(position) {
    const overlay = document.createElement('img');
    overlay.src = WASHINGTON_IMAGE_URL;
    overlay.className = 'washington-leader-overlay';
    overlay.style.cssText = `
        position: fixed;
        ${position === 'left' ? 'left: 15%;' : 'right: 15%;'}
        bottom: 5%;
        height: 80vh;
        max-height: 1000px;
        pointer-events: none;
        z-index: 100;
        object-fit: contain;
        ${position === 'right' ? 'transform: scaleX(-1);' : ''}
    `;
    document.body.appendChild(overlay);
    return overlay;
}

function removeOverlays() {
    if (washingtonOverlayLeft) {
        washingtonOverlayLeft.remove();
        washingtonOverlayLeft = null;
    }
    if (washingtonOverlayRight) {
        washingtonOverlayRight.remove();
        washingtonOverlayRight = null;
    }
}

// Helper to check if a playerID is Washington
function isWashingtonPlayer(playerID) {
    try {
        const player = Players.get(playerID);
        if (!player) return false;
        const leader = GameInfo.Leaders.lookup(player.leaderType);
        if (!leader) return false;
        return leader.LeaderType === LEADER_TYPE;
    } catch (e) {
        console.error('[GhostsLeaderPack] Error checking leader type:', e);
        return false;
    }
}

// Patch showLeftLeaderModel
const originalShowLeftLeaderModel = LeaderModelManager.showLeftLeaderModel.bind(LeaderModelManager);
LeaderModelManager.showLeftLeaderModel = function(playerID) {
    originalShowLeftLeaderModel(playerID);

    // Remove existing left overlay
    if (washingtonOverlayLeft) {
        washingtonOverlayLeft.remove();
        washingtonOverlayLeft = null;
    }

    // Create overlay for Washington
    if (isWashingtonPlayer(playerID)) {
        washingtonOverlayLeft = createOverlay('left');
    }
};

// Patch showRightLeaderModel
const originalShowRightLeaderModel = LeaderModelManager.showRightLeaderModel.bind(LeaderModelManager);
LeaderModelManager.showRightLeaderModel = function(playerID) {
    originalShowRightLeaderModel(playerID);

    // Remove existing right overlay
    if (washingtonOverlayRight) {
        washingtonOverlayRight.remove();
        washingtonOverlayRight = null;
    }

    // Create overlay for Washington
    if (isWashingtonPlayer(playerID)) {
        washingtonOverlayRight = createOverlay('right');
    }
};

// Patch clear to remove overlays
const originalClear = LeaderModelManager.clear.bind(LeaderModelManager);
LeaderModelManager.clear = function() {
    originalClear();
    removeOverlays();
};

// Also patch showLeadersFirstMeet for the first meeting scenario
const originalShowLeadersFirstMeet = LeaderModelManager.showLeadersFirstMeet.bind(LeaderModelManager);
LeaderModelManager.showLeadersFirstMeet = function(params) {
    originalShowLeadersFirstMeet(params);

    // Remove existing overlays
    removeOverlays();

    // Check left player (initiator)
    if (params.initiatorPlayerID !== undefined && isWashingtonPlayer(params.initiatorPlayerID)) {
        washingtonOverlayLeft = createOverlay('left');
    }

    // Check right player (recipient)
    if (params.recipientPlayerID !== undefined && isWashingtonPlayer(params.recipientPlayerID)) {
        washingtonOverlayRight = createOverlay('right');
    }
};

console.log('[GhostsLeaderPack] Game UI script loaded - Washington 2D overlay enabled for diplomacy');
