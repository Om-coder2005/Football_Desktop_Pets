document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.getElementById('player-grid');
    const closeBtn = document.getElementById('close-btn');
    const activeTag = document.getElementById('active-tag');

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            if (window.launcherAPI && window.launcherAPI.closeLauncher) {
                window.launcherAPI.closeLauncher();
            }
        });
    }

    if (!window.launcherAPI || !window.launcherAPI.getPlayers) {
        console.error('Launcher API unavailable');
        return;
    }

    try {
        const { catalog, activePlayerId } = await window.launcherAPI.getPlayers();
        const players = catalog.players || [];

        const activePlayer = players.find(p => p.id === activePlayerId) || players[0];
        if (activeTag && activePlayer) {
            activeTag.textContent = `ACTIVE: ${activePlayer.name.toUpperCase()}`;
        }

        grid.innerHTML = '';

        players.forEach(player => {
            const isCurrent = player.id === activePlayerId;
            const card = document.createElement('div');
            card.className = `player-card ${isCurrent ? 'current-player' : ''}`;

            // Resolve preview image path
            const dir = player.assetsDir || player.id;
            let previewPath = player.preview;
            if (!previewPath) {
                previewPath = `${dir}/preview.png`;
            }
            const previewUrl = player.resolvedPreviewUrl || `../../assets/${player.preview || (dir + '/frames/frame-001.png')}`;

            const celebrationName = (player.activities && player.activities.celebrate && player.activities.celebrate.name)
                ? player.activities.celebrate.name
                : 'Signature Celebration';

            card.innerHTML = `
                ${isCurrent ? '<div class="current-badge">● CURRENT PET</div>' : ''}
                <div class="sprite-frame">
                    <img class="player-sprite" src="${previewUrl}" alt="${player.name}" />
                </div>
                <div class="player-info">
                    <div class="player-name">${player.name}</div>
                    <div class="player-meta">${(player.country || 'World').toUpperCase()} • #${player.number || '10'}</div>
                    <div class="player-celebration">${celebrationName}</div>
                </div>
                <button class="select-btn" type="button">SELECT PET</button>
            `;

            card.addEventListener('click', (e) => {
                // Prevent duplicate triggering if button itself clicked
                if (window.launcherAPI && window.launcherAPI.selectPlayer) {
                    window.launcherAPI.selectPlayer(player.id);
                }
            });

            grid.appendChild(card);
        });
    } catch (err) {
        console.error('Failed to load players in launcher:', err);
    }
});
