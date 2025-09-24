
document.addEventListener('DOMContentLoaded', () => {
    console.log('Script loaded and DOM content parsed.');
    try {
        // --- DOM要素の取得 ---
        const setupSection = document.getElementById('setup-section');
        const gameSection = document.getElementById('game-section');

        // 設定セクション
        const homeTeamNameInput = document.getElementById('home-team-name');
        const awayTeamNameInput = document.getElementById('away-team-name');
        const homePlayerList = document.getElementById('home-player-list');
        const addHomePlayerBtn = document.getElementById('add-home-player');
        const startGameBtn = document.getElementById('start-game');
        const matchDurationInput = document.getElementById('match-duration');
    const matchDateInput = document.getElementById('match-date');

        // チーム管理セクション
        const registeredTeamsSelect = document.getElementById('registered-teams-select');
        const loadTeamBtn = document.getElementById('load-team-btn');
        const saveTeamBtn = document.getElementById('save-team-btn');
        const deleteTeamBtn = document.getElementById('delete-team-btn');

        // 試合セクション
        const gameTitle = document.getElementById('game-title');
        const timerDisplay = document.getElementById('timer');
        const scoreDisplay = document.getElementById('score');
        const timerControlBtn = document.getElementById('timer-control');
        const resetTimerBtn = document.getElementById('reset-timer');
        const endMatchBtn = document.getElementById('end-match-btn'); // 試合終了ボタン
        // const playerSelect = document.getElementById('player-select'); // ドロップダウンは削除
        const playerSelectionPane = document.getElementById('player-selection-pane');
        let playerBtns; // 選手ボタンは動的に生成されるため、後で取得
        const shotPositionButtons = document.getElementById('shot-position-buttons');
        let shotPositionBtns; // シュート位置ボタンは動的に生成されるため、後で取得
        const actionBtns = document.querySelectorAll('.action-btn');
        const actionLogBody = document.querySelector('#action-log tbody');
        const exportCsvBtn = document.getElementById('export-csv');
        const showAnalysisBtn = document.getElementById('show-analysis');
        const analysisResult = document.getElementById('analysis-result');
        const shotChartCanvas = document.getElementById('shot-chart');
        let shotChartInstance = null; // Chart.jsインスタンスを保持
        let pastMatchChartInstance = null; // 過去の試合のChart.jsインスタンスを保持

        // 過去の試合結果セクション
        const pastMatchesSelect = document.getElementById('past-matches-select');
        const viewMatchResultBtn = document.getElementById('view-match-result-btn');
        const deleteMatchResultBtn = document.getElementById('delete-match-result-btn');
        const matchResultDisplay = document.getElementById('match-result-display');

        // --- 状態管理 ---
        let homeTeam = { name: '', players: [] };
        let awayTeam = { name: '' };
        let score = { home: 0, away: 0 };
        let gameLog = [];
        let timerInterval;
        let timerRunning = false;
        let totalSeconds = 0; // 現在の残り時間（秒）
        let initialTotalSeconds = 0; // 初期設定された合計時間（秒）
    let teams = []; // 登録されたチームのリスト
    let pastMatches = []; // 過去の試合結果のリスト
    let selectedPlayerName = null; // 現在選択されている選手名
    let currentShotPosition = null; // 現在選択されているシュート位置

    // --- localStorage関連関数 ---
    function saveTeamsToLocalStorage() {
        localStorage.setItem('handballTeams', JSON.stringify(teams));
    }

    function loadTeamsFromLocalStorage() {
        const storedTeams = localStorage.getItem('handballTeams');
        if (storedTeams) {
            teams = JSON.parse(storedTeams);
        } else {
            teams = [];
        }
        updateRegisteredTeamsSelect();
    }

    function updateRegisteredTeamsSelect() {
        registeredTeamsSelect.innerHTML = '<option value="">-- チームを選択 --</option>';
        teams.forEach(team => {
            const option = document.createElement('option');
            option.value = team.name;
            option.textContent = team.name;
            registeredTeamsSelect.appendChild(option);
        });
    }

    function saveMatchResultsToLocalStorage() {
        localStorage.setItem('handballMatchResults', JSON.stringify(pastMatches));
    }

    function loadMatchResultsFromLocalStorage() {
        const storedResults = localStorage.getItem('handballMatchResults');
        if (storedResults) {
            pastMatches = JSON.parse(storedResults);
        } else {
            pastMatches = [];
        }
        updatePastMatchesSelect();
    }

    function updatePastMatchesSelect() {
        pastMatchesSelect.innerHTML = '<option value="">-- 試合を選択 --</option>';
        pastMatches.forEach(match => {
            const option = document.createElement('option');
            option.value = match.id;
            option.textContent = `${match.date} - ${match.homeTeamName} vs ${match.awayTeamName} (${match.finalScoreHome}-${match.finalScoreAway})`;
            pastMatchesSelect.appendChild(option);
        });
    }

    // --- 設定フェーズ ---

    // ページロード時にチームと試合結果をロード
    loadTeamsFromLocalStorage();
    loadMatchResultsFromLocalStorage();

        // 選手入力欄の追加
        console.log('addHomePlayerBtn:', addHomePlayerBtn);
        addHomePlayerBtn.addEventListener('click', () => {
            console.log('Add player button clicked.');
            const playerCount = homePlayerList.children.length + 1;
            const newPlayerInput = document.createElement('input');
            newPlayerInput.type = 'text';
            newPlayerInput.className = 'player-name';
            newPlayerInput.placeholder = `選手名 #${playerCount}`;
            homePlayerList.appendChild(newPlayerInput);
        });

        // 試合開始
        startGameBtn.addEventListener('click', () => {
            // チーム情報の設定
            homeTeam.name = homeTeamNameInput.value || '自チーム';
            awayTeam.name = awayTeamNameInput.value || '相手チーム';
            
            homeTeam.players = [];
            const playerInputs = homePlayerList.querySelectorAll('.player-name');
            playerInputs.forEach(input => {
                if (input.value) {
                    homeTeam.players.push(input.value);
                }
            });

            if (homeTeam.players.length === 0) {
                alert('自チームの選手を1人以上登録してください。');
                return;
            }

            // 試合時間の設定
            const durationMinutes = parseInt(matchDurationInput.value, 10);
            if (isNaN(durationMinutes) || durationMinutes <= 0) {
                alert('有効な試合時間を分単位で入力してください。');
                return;
            }
            initialTotalSeconds = durationMinutes * 60;
            totalSeconds = initialTotalSeconds;
            timerDisplay.textContent = formatTime(totalSeconds);

            // 試合日付の取得
            const matchDate = matchDateInput.value;
            if (!matchDate) {
                alert('試合日付を入力してください。');
                return;
            }

            // 選手ボタンの生成
            playerSelectionPane.innerHTML = '';
            homeTeam.players.forEach(player => {
                const playerBtn = document.createElement('button');
                playerBtn.classList.add('player-btn');
                playerBtn.textContent = player;
                playerBtn.dataset.playerName = player;
                playerSelectionPane.appendChild(playerBtn);
            });
            playerBtns = document.querySelectorAll('.player-btn');
            playerBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    // 既存の選択を解除
                    playerBtns.forEach(pBtn => pBtn.classList.remove('selected'));
                    // 新しい選択を適用
                    btn.classList.add('selected');
                    selectedPlayerName = btn.dataset.playerName;
                });
            });

            // シュート位置ボタンのイベントリスナー設定
            shotPositionBtns = document.querySelectorAll('.shot-position-btn');
            shotPositionBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    shotPositionBtns.forEach(spBtn => spBtn.classList.remove('selected'));
                    btn.classList.add('selected');
                    currentShotPosition = btn.dataset.position;
                });
            });

            // UIの切り替え
            gameTitle.textContent = `${homeTeam.name} vs ${awayTeam.name}`;
            updateScoreDisplay();
            setupSection.style.display = 'none';
            gameSection.style.display = 'block';
        });

        // チーム保存ボタン
        saveTeamBtn.addEventListener('click', () => {
            const teamName = homeTeamNameInput.value.trim();
            if (!teamName) {
                alert('チーム名を入力してください。');
                return;
            }

            const playerInputs = homePlayerList.querySelectorAll('.player-name');
            const players = Array.from(playerInputs).map(input => input.value.trim()).filter(name => name);

            if (players.length === 0) {
                alert('選手を1人以上登録してください。');
                return;
            }

            const existingTeamIndex = teams.findIndex(team => team.name === teamName);
            if (existingTeamIndex !== -1) {
                // 既存チームを更新
                teams[existingTeamIndex] = { name: teamName, players: players };
                alert(`チーム「${teamName}」を更新しました。`);
            } else {
                // 新規チームとして追加
                teams.push({ name: teamName, players: players });
                alert(`チーム「${teamName}」を保存しました。`);
            }
            saveTeamsToLocalStorage();
            updateRegisteredTeamsSelect();
        });

        // チーム読み込みボタン
        loadTeamBtn.addEventListener('click', () => {
            const selectedTeamName = registeredTeamsSelect.value;
            if (!selectedTeamName) {
                alert('読み込むチームを選択してください。');
                return;
            }

            const teamToLoad = teams.find(team => team.name === selectedTeamName);
            if (teamToLoad) {
                homeTeamNameInput.value = teamToLoad.name;
                homePlayerList.innerHTML = ''; // 既存の選手リストをクリア
                teamToLoad.players.forEach((player, index) => {
                    const newPlayerInput = document.createElement('input');
                    newPlayerInput.type = 'text';
                    newPlayerInput.className = 'player-name';
                    newPlayerInput.placeholder = `選手名 #${index + 1}`;
                    newPlayerInput.value = player;
                    homePlayerList.appendChild(newPlayerInput);
                });
                alert(`チーム「${selectedTeamName}」を読み込みました。`);
            }
        });

        // チーム削除ボタン
        deleteTeamBtn.addEventListener('click', () => {
            const selectedTeamName = registeredTeamsSelect.value;
            if (!selectedTeamName) {
                alert('削除するチームを選択してください。');
                return;
            }

            if (confirm(`チーム「${selectedTeamName}」を本当に削除しますか？`)) {
                teams = teams.filter(team => team.name !== selectedTeamName);
                saveTeamsToLocalStorage();
                updateRegisteredTeamsSelect();
                // 入力フィールドもクリア
                homeTeamNameInput.value = '';
                homePlayerList.innerHTML = '<input type="text" class="player-name" placeholder="選手名 #1">';
                alert(`チーム「${selectedTeamName}」を削除しました。`);
            }
        });

        // --- 試合フェーズ ---

        // タイマー制御
        timerControlBtn.addEventListener('click', () => {
            if (totalSeconds <= 0) {
                alert('試合時間が設定されていません、または0です。');
                return;
            }
            if (timerRunning) {
                clearInterval(timerInterval);
                timerControlBtn.textContent = 'タイマー再開';
            } else {
                timerInterval = setInterval(updateTimer, 1000);
                timerControlBtn.textContent = 'タイマー停止';
            }
            timerRunning = !timerRunning;
        });

        // タイマーリセット
        resetTimerBtn.addEventListener('click', () => {
            clearInterval(timerInterval);
            timerRunning = false;
            totalSeconds = initialTotalSeconds; // 初期設定された時間に戻す
            timerDisplay.textContent = formatTime(totalSeconds);
            timerControlBtn.textContent = 'タイマー開始';
            timerControlBtn.disabled = false; // リセットで有効化
        });

        // 試合終了 & 結果保存ボタン
        endMatchBtn.addEventListener('click', () => {
            if (confirm('試合を終了し、結果を保存しますか？')) {
                clearInterval(timerInterval);
                timerRunning = false;
                saveMatchResult();
                resetGameState();
                setupSection.style.display = 'block';
                gameSection.style.display = 'none';
            }
        });

        // 試合結果を保存する関数
        function saveMatchResult() {
            const matchId = Date.now(); // ユニークなIDとしてタイムスタンプを使用
            const matchDate = matchDateInput.value;
            const homeTeamName = homeTeam.name;
            const awayTeamName = awayTeam.name;
            const finalScoreHome = score.home;
            const finalScoreAway = score.away;

            const matchResult = {
                id: matchId,
                date: matchDate,
                homeTeamName: homeTeamName,
                awayTeamName: awayTeamName,
                finalScoreHome: finalScoreHome,
                finalScoreAway: finalScoreAway,
                gameLog: [...gameLog] // gameLogのコピーを保存
            };
            pastMatches.push(matchResult);
            saveMatchResultsToLocalStorage();
            updatePastMatchesSelect();
            alert('試合結果を保存しました。');
        }

        // ゲーム状態をリセットする関数
        function resetGameState() {
            homeTeam = { name: '', players: [] };
            awayTeam = { name: '' };
            score = { home: 0, away: 0 };
            gameLog = [];
            totalSeconds = 0;
            initialTotalSeconds = 0;
            timerDisplay.textContent = '00:00';
            scoreDisplay.textContent = '0 - 0';
            actionLogBody.innerHTML = '';
            timerControlBtn.textContent = 'タイマー開始';
            timerControlBtn.disabled = false;
            // チーム設定入力欄もクリア
            homeTeamNameInput.value = '';
            awayTeamNameInput.value = '';
            homePlayerList.innerHTML = '<input type="text" class="player-name" placeholder="選手名 #1">';
            // playerSelect.innerHTML = ''; // ドロップダウンは削除
            playerSelectionPane.innerHTML = ''; // 選手選択ペインをクリア
            selectedPlayerName = null; // 選択選手をリセット
            currentShotPosition = null; // 選択シュート位置をリセット
            if (playerBtns) playerBtns.forEach(btn => btn.classList.remove('selected'));
            if (shotPositionBtns) shotPositionBtns.forEach(btn => btn.classList.remove('selected'));
            matchDurationInput.value = '30';
            matchDateInput.value = '';
        }

        // タイマー更新関数
        function updateTimer() {
            if (totalSeconds <= 0) {
                clearInterval(timerInterval);
                timerRunning = false;
                timerDisplay.textContent = '00:00';
                timerControlBtn.textContent = '試合終了';
                timerControlBtn.disabled = true; // 試合終了後はボタンを無効化
                alert('試合終了です！');
                saveMatchResult(); // タイマー終了時に結果を自動保存
                return;
            }
            totalSeconds--;
            timerDisplay.textContent = formatTime(totalSeconds);
        }

        // 時間フォーマット関数
        function formatTime(totalSeconds) {
            const mins = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
            const secs = (totalSeconds % 60).toString().padStart(2, '0');
            return `${mins}:${secs}`;
        }

        // アクションボタンの処理
        actionBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                if (!timerRunning && totalSeconds > 0) {
                    alert('タイマーを開始してください。');
                    return;
                }
                if (totalSeconds <= 0) {
                    alert('試合は終了しています。');
                    return;
                }
                const action = btn.dataset.action;
                // const selectedPlayer = playerSelect.value; // ドロップダウンは削除
                const selectedPlayer = selectedPlayerName; // 選択された選手名を使用
                const currentTime = timerDisplay.textContent;
                // const selectedShotPosition = shotPositionSelect.value; // ドロップダウンは削除
                const selectedShotPosition = currentShotPosition; // 選択されたシュート位置を使用

                if (!selectedPlayer && !action.startsWith('opponent')) {
                    alert('選手を選択してください。');
                    return;
                }

                let team = homeTeam.name;
                let player = selectedPlayer;
                let shotPosition = '';

                // シュートアクションの場合のみシュート位置を記録
                if (action === 'goal' || action === '7m_goal' || action === 'miss') {
                    shotPosition = selectedShotPosition;
                }

                // アクションに応じた処理
                if (action.startsWith('opponent')) {
                    team = awayTeam.name;
                    player = '-';
                    if (action === 'opponent_goal') {
                        score.away++;
                    }
                } else {
                    if (action === 'goal' || action === '7m_goal') {
                        score.home++;
                    }
                }
                
                // ログの記録
                const logEntry = {
                    time: currentTime,
                    team: team,
                    player: player,
                    action: translateAction(action),
                    shotPosition: shotPosition // シュート位置を追加
                };
                gameLog.push(logEntry);

                updateScoreDisplay();
                renderLog();
            }); // btn.addEventListenerの閉じ括弧
        }); // actionBtns.forEachの閉じ括弧

        // スコア表示の更新
        function updateScoreDisplay() {
            scoreDisplay.textContent = `${score.home} - ${score.away}`;
        }

        // ログの描画
        function renderLog() {
            actionLogBody.innerHTML = ''; // 既存のログをクリア
            gameLog.forEach(log => {
                const row = actionLogBody.insertRow();
                row.insertCell(0).textContent = log.time;
                row.insertCell(1).textContent = log.team;
                row.insertCell(2).textContent = log.player;
                row.insertCell(3).textContent = log.action;
                row.insertCell(4).textContent = log.shotPosition || '-'; // シュート位置を表示
            });
        }
        
        // アクション名を日本語に変換
        function translateAction(action) {
            const map = {
                'goal': 'ゴール',
                '7m_goal': '7mスローゴール',
                'miss': 'シュートミス',
                'save': 'セーブ',
                'foul': 'ファウル',
                'yellow_card': '警告',
                'red_card': '退場',
                'opponent_goal': 'ゴール'
            };
            return map[action] || action;
        }

        // --- データ出力と分析 ---

        // 分析結果を表示する汎用関数
        function displayAnalysisResults(gameLogData, homeTeamNameData, targetElement, chartCanvasElement) {
            if (gameLogData.length === 0) {
                targetElement.innerHTML = '<p>ログデータがありません。</p>';
                if (chartCanvasElement && chartCanvasElement.chart) {
                    chartCanvasElement.chart.destroy();
                }
                return;
            }

            const playerStats = {};

            // 選手ごとにデータを集計
            gameLogData.forEach(log => {
                if (log.team === homeTeamNameData && log.player !== '-') {
                    if (!playerStats[log.player]) {
                        playerStats[log.player] = {
                            goals: 0,
                            '7m_goals': 0,
                            misses: 0,
                            fouls: 0,
                            shotPositions: {} // シュート位置ごとの統計を追加
                        };
                    }

                    switch (log.action) {
                        case 'ゴール':
                            playerStats[log.player].goals++;
                            break;
                        case '7mスローゴール':
                            playerStats[log.player]['7m_goals']++;
                            break;
                        case 'シュートミス':
                            playerStats[log.player].misses++;
                            break;
                        case 'ファウル':
                            playerStats[log.player].fouls++;
                            break;
                    }
                    // シュート位置の統計
                    if (log.shotPosition) {
                        if (!playerStats[log.player].shotPositions[log.shotPosition]) {
                            playerStats[log.player].shotPositions[log.shotPosition] = 0;
                        }
                        playerStats[log.player].shotPositions[log.shotPosition]++;
                    }
                }
            });

            // 結果をHTMLで生成
            let analysisHTML = '<h4>選手別スタッツ</h4>';
            analysisHTML += '<table><thead><tr><th>選手</th><th>ゴール</th><th>7mゴール</th><th>シュートミス</th><th>シュート率</th><th>シュート位置</th></tr></thead><tbody>';

            for (const player in playerStats) {
                const stats = playerStats[player];
                const totalShots = stats.goals + stats['7m_goals'] + stats.misses;
                const shotPercentage = totalShots > 0 ? ((stats.goals + stats['7m_goals']) / totalShots * 100).toFixed(1) : 0;
                let shotPosDetails = Object.entries(stats.shotPositions).map(([pos, count]) => `${pos}: ${count}`).join(', ');
                if (!shotPosDetails) shotPosDetails = '-';

                analysisHTML += `<tr>
                    <td>${player}</td>
                    <td>${stats.goals}</td>
                    <td>${stats['7m_goals']}</td>
                    <td>${stats.misses}</td>
                    <td>${shotPercentage}%</td>
                    <td>${shotPosDetails}</td>
                </tr>`;
            }

            analysisHTML += '</tbody></table>';
            targetElement.innerHTML = analysisHTML;
            targetElement.style.display = 'block';

            // グラフの描画
            if (chartCanvasElement) {
                if (chartCanvasElement.chart) {
                    chartCanvasElement.chart.destroy(); // 既存のグラフを破棄
                }

                const playerNames = Object.keys(playerStats);
                const playerGoals = playerNames.map(name => playerStats[name].goals + playerStats[name]['7m_goals']);
                const playerShotPercentages = playerNames.map(name => {
                    const stats = playerStats[name];
                    const totalShots = stats.goals + stats['7m_goals'] + stats.misses;
                    return totalShots > 0 ? ((stats.goals + stats['7m_goals']) / totalShots * 100) : 0;
                });

                chartCanvasElement.chart = new Chart(chartCanvasElement, {
                    type: 'bar',
                    data: {
                        labels: playerNames,
                        datasets: [
                            {
                                label: 'ゴール数',
                                data: playerGoals,
                                backgroundColor: 'rgba(75, 192, 192, 0.6)',
                                borderColor: 'rgba(75, 192, 192, 1)',
                                borderWidth: 1
                            },
                            {
                                label: 'シュート率 (%)',
                                data: playerShotPercentages,
                                backgroundColor: 'rgba(153, 102, 255, 0.6)',
                                borderColor: 'rgba(153, 102, 255, 1)',
                                borderWidth: 1,
                                yAxisID: 'y-percentage' // 別のY軸を使用
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: {
                            y: {
                                beginAtZero: true,
                                title: {
                                    display: true,
                                    text: 'ゴール数'
                                }
                            },
                            'y-percentage': {
                                type: 'linear',
                                position: 'right',
                                beginAtZero: true,
                                max: 100,
                                title: {
                                    display: true,
                                    text: 'シュート率 (%)'
                                },
                                grid: {
                                    drawOnChartArea: false // グラフエリアにグリッド線を描画しない
                                }
                            }
                        }
                    }
                });
            }
        }

        // CSVエクスポート
        exportCsvBtn.addEventListener('click', () => {
            if (gameLog.length === 0) {
                alert('ログデータがありません。');
                return;
            }

            const headers = ['時間', 'チーム', '選手', 'アクション', 'シュート位置']; // ヘッダーにシュート位置を追加
            const csvContent = [
                headers.join(','),
                ...gameLog.map(log => {
                    return [
                        log.time,
                        log.team,
                        log.player,
                        log.action,
                        log.shotPosition || '' // シュート位置を追加
                    ].join(',');
                })
            ].join('\n');

            const bom = new Uint8Array([0xEF, 0xBB, 0xBF]);
            const blob = new Blob([bom, csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'handball_log.csv';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        });

        // スコア分析
        showAnalysisBtn.addEventListener('click', () => {
            displayAnalysisResults(gameLog, homeTeam.name, analysisResult, shotChartCanvas);
        });

        // 過去の試合結果を表示
        viewMatchResultBtn.addEventListener('click', () => {
            const selectedMatchId = pastMatchesSelect.value;
            if (!selectedMatchId) {
                alert('表示する試合を選択してください。');
                return;
            }

            const matchToDisplay = pastMatches.find(match => match.id == selectedMatchId);
            if (matchToDisplay) {
                let displayHTML = `
                    <h3>${matchToDisplay.date} - ${matchToDisplay.homeTeamName} vs ${matchToDisplay.awayTeamName}</h3>
                    <p>最終スコア: ${matchToDisplay.finalScoreHome} - ${matchToDisplay.finalScoreAway}</p>
                    <h4>アクションログ</h4>
                    <table>
                        <thead>
                            <tr>
                                <th>時間</th>
                                <th>チーム</th>
                                <th>選手</th>
                                <th>アクション</th>
                                <th>シュート位置</th>
                            </tr>
                        </thead>
                        <tbody>
                `;
                matchToDisplay.gameLog.forEach(log => {
                    displayHTML += `
                        <tr>
                            <td>${log.time}</td>
                            <td>${log.team}</td>
                            <td>${log.player}</td>
                            <td>${log.action}</td>
                            <td>${log.shotPosition || '-'}</td>
                        </tr>
                    `;
                });
                displayHTML += `
                        </tbody>
                    </table>
                    <div class="past-match-analysis-container">
                        <h4>分析結果</h4>
                        <canvas id="past-match-shot-chart"></canvas>
                    </div>
                `;
                matchResultDisplay.innerHTML = displayHTML;
                
                // 過去の試合の分析を表示
                const pastMatchChartCanvas = document.getElementById('past-match-shot-chart');
                displayAnalysisResults(matchToDisplay.gameLog, matchToDisplay.homeTeamName, matchResultDisplay.querySelector('.past-match-analysis-container'), pastMatchChartCanvas);

            } else {
                matchResultDisplay.innerHTML = '<p>選択された試合が見つかりません。</p>';
            }
        });

        // 過去の試合結果を削除
        deleteMatchResultBtn.addEventListener('click', () => {
            const selectedMatchId = pastMatchesSelect.value;
            if (!selectedMatchId) {
                alert('削除する試合を選択してください。');
                return;
            }

            if (confirm('選択された試合結果を本当に削除しますか？')) {
                pastMatches = pastMatches.filter(match => match.id != selectedMatchId);
                saveMatchResultsToLocalStorage();
                updatePastMatchesSelect();
                matchResultDisplay.innerHTML = ''; // 表示をクリア
                alert('試合結果を削除しました。');
            }
        });

    } catch (error) {
        console.error('Error in DOMContentLoaded listener:', error);
        alert('アプリケーションの読み込み中にエラーが発生しました。開発者ツールで詳細を確認してください。');
    }
});
