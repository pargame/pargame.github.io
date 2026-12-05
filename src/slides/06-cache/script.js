let currentSlide = 1;
const totalSlides = 4;
let simScenario = 0;
let simStep = 0;
let simAutoTimer = null;

const SCENARIOS = [
    {
        title: "행 우선 순회 (Row-Major)",
        maxStep: 8,
        code: [
            { text: "// 1. 행 우선 순회 (Row-Major: 공간 지역성 극대화)", hint: "" },
            { text: "int main() {", hint: "// Step 0: 진입점 실행 (L1 캐시 초기 상태)" },
            { text: "    int sum = 0;", hint: "// Step 1: arr[0][0] 접근 ➔ Line #0 MISS 적재" },
            { text: "    for (int r = 0; r < 4; ++r) {", hint: "// Step 2: arr[0][1] 접근 ➔ L1 HIT!" },
            { text: "        for (int c = 0; c < 4; ++c) {", hint: "// Step 3~4: arr[0][2..3] ➔ 연속 HIT!" },
            { text: "            sum += arr[r][c];", hint: "// Step 5~6: 다음 행 arr[1][0..1] 순회" },
            { text: "        }", hint: "// Step 7: 잔여 원소 순회 완료 (연속 Hit)" },
            { text: "    }", hint: "" },
            { text: "    return sum;", hint: "// Step 8: 종료 (적중률 ~93.8% 달성)" },
            { text: "}", hint: "" }
        ]
    },
    {
        title: "열 우선 순회 (Column-Major)",
        maxStep: 7,
        code: [
            { text: "// 2. 열 우선 순회 (Column-Major: 공간 지역성 파괴)", hint: "" },
            { text: "int main() {", hint: "// Step 0: 진입점 실행 (L1 캐시 초기 상태)" },
            { text: "    int sum = 0;", hint: "// Step 1: arr[0][0] 접근 ➔ Line #0 MISS 적재" },
            { text: "    for (int c = 0; c < 4; ++c) {", hint: "// Step 2: arr[1][0] 64B 점프 ➔ Line #1 MISS!" },
            { text: "        for (int r = 0; r < 4; ++r) {", hint: "// Step 3: arr[2][0] 64B 점프 ➔ Line #2 MISS!" },
            { text: "            sum += arr[r][c];", hint: "// Step 4: arr[3][0] 64B 점프 ➔ 4연속 MISS!" },
            { text: "        }", hint: "// Step 5~6: 열 우선 순회 지속 ➔ 캐시 스래싱" },
            { text: "    }", hint: "" },
            { text: "    return sum;", hint: "// Step 7: 종료 (적중률 ~10%대 추락, 버스 정체)" },
            { text: "}", hint: "" }
        ]
    },
    {
        title: "시간적 지역성 루프 (Temporal Locality)",
        maxStep: 7,
        code: [
            { text: "// 3. 시간적 지역성 루프 (Temporal Locality Loop)", hint: "" },
            { text: "int main() {", hint: "// Step 0: 진입점 실행 (SP: @8000)" },
            { text: "    int sum = 0; int* ptr = &sum;", hint: "// Step 1: 지역 변수 sum 할당 (스택 @8000)" },
            { text: "    for (int i = 0; i < 1000; ++i) {", hint: "// Step 2: 루프 0회차 *ptr 접근 ➔ MISS (라인 적재)" },
            { text: "        *ptr += i;", hint: "// Step 3~5: 루프 1~3회차 재참조 ➔ 100% L1 HIT!" },
            { text: "    }", hint: "// Step 6: 1,000회 루프 완주 (누적 999회 HIT)" },
            { text: "    return sum;", hint: "// Step 7: main() 정상 종료 (100%에 근접한 속도)" },
            { text: "}", hint: "" }
        ]
    }
];

function updateSlide() {
    simStopAuto();
    document.querySelectorAll('.slide').forEach((s, idx) => {
        s.classList.toggle('active', (idx + 1) === currentSlide);
    });
    document.getElementById('slideIndicator').innerText = `Slide ${currentSlide} / ${totalSlides}`;
    document.getElementById('prevSlideBtn').disabled = (currentSlide === 1);
    document.getElementById('nextSlideBtn').disabled = (currentSlide === totalSlides);

    if (currentSlide === 4) {
        simRender();
    }
}

function nextSlide() {
    if (currentSlide < totalSlides) {
        currentSlide++;
        updateSlide();
    }
}

function prevSlide() {
    if (currentSlide > 1) {
        currentSlide--;
        updateSlide();
    }
}

window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
        nextSlide();
    } else if (e.key === 'ArrowLeft') {
        prevSlide();
    } else if (currentSlide === 4) {
        if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === ' ') {
            e.preventDefault();
            simNext();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            simPrev();
        } else if (e.key.toLowerCase() === 'p') {
            simToggleAuto();
        } else if (e.key.toLowerCase() === 'r') {
            simReset();
        }
    }
});

function simSetScenario(sc) {
    simScenario = sc;
    document.querySelectorAll('#slide-4 .btn-scenario').forEach((b, idx) => {
        b.classList.toggle('active', idx === sc);
    });
    simReset();
}

function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function simRenderCodeView(activeLineIdx) {
    const view = document.getElementById('sim-code-view');
    const lines = SCENARIOS[simScenario].code;
    view.innerHTML = lines.map((item, idx) => {
        const isCurr = (idx === activeLineIdx);
        const lineText = item.text;
        const lineHint = item.hint || '';

        let codeHtml = escapeHtml(lineText);
        if (codeHtml.trim().startsWith('//')) {
            codeHtml = `<span class="tok-comment">${codeHtml}</span>`;
        } else {
            codeHtml = codeHtml.replace(/\b(int|void|return|for)\b/g, '<span class="tok-kw">$1</span>');
            codeHtml = codeHtml.replace(/\b(main)\b(?=\s*\()/g, '<span class="tok-fn">$1</span>');
            codeHtml = codeHtml.replace(/\b(\d+)\b/g, '<span class="tok-num">$1</span>');
        }

        const numHtml = `<span class="code-num">${idx + 1}</span>`;
        const hintHtml = lineHint ? `<span class="code-hint">${escapeHtml(lineHint)}</span>` : '';
        const activeTag = isCurr ? `<span class="code-active-tag">▶ CURRENT</span>` : '';

        return `<div class="code-line ${isCurr ? 'current' : ''}">
            ${numHtml}
            <span class="code-text">${codeHtml}</span>
            ${hintHtml}
            ${activeTag}
        </div>`;
    }).join('');
}

function renderCacheSlots(slots, activeIdx, isHit) {
    const container = document.getElementById('cache-slots-container');
    let html = '';
    for (let i = 0; i < 4; ++i) {
        const s = slots[i] || { valid: false, tag: '-', range: '-', label: 'Empty' };
        let rowClass = 'cache-slot-row';
        let statusBadge = '<span style="color:var(--text-muted);">EMPTY</span>';

        if (s.valid) {
            if (i === activeIdx) {
                rowClass += isHit ? ' active-hit' : ' active-miss';
                statusBadge = isHit
                    ? '<span style="color:var(--accent-blue); font-weight:800;">HIT! (+1 cyc)</span>'
                    : '<span style="color:var(--accent-amber); font-weight:800;">LOADED (+100 cyc)</span>';
            } else {
                statusBadge = '<span style="color:var(--accent-green);">VALID (64B)</span>';
            }
        }

        html += `<div class="${rowClass}">
            <div><span>Slot ${i}</span> &nbsp;|&nbsp; <span class="addr-chip ${s.valid ? 'addr-cache' : ''}">${s.tag}</span></div>
            <div><span style="color:var(--text-sub);">${s.range}</span></div>
            <div>${statusBadge}</div>
        </div>`;
    }
    container.innerHTML = html;
}

function renderArrayGrid(activeRow, activeCol, cachedRows) {
    const container = document.getElementById('array-grid-container');
    const baseAddrs = [4000, 4064, 4128, 4192];
    let html = '';

    for (let r = 0; r < 4; ++r) {
        const isRowCached = cachedRows.includes(r);
        html += `<div class="array-row">
            <span class="row-label addr-chip ${isRowCached ? 'addr-cache' : 'addr-dram'}">@${baseAddrs[r]} (r${r})</span>`;

        for (let c = 0; c < 4; ++c) {
            const isTarget = (r === activeRow && c === activeCol);
            let cellClass = 'arr-cell';
            if (isRowCached) cellClass += ' cached';
            if (isTarget) cellClass += ' current-access';

            html += `<div class="${cellClass}">arr[${r}][${c}]</div>`;
        }
        html += `</div>`;
    }
    container.innerHTML = html;
}

function simRender() {
    const anchor = document.getElementById('sim-anchor');
    const badge = document.getElementById('sim-badge');
    const desc = document.getElementById('sim-desc');
    const hudPc = document.getElementById('hud-pc');
    const hudTarget = document.getElementById('hud-target');
    const hudAddr = document.getElementById('hud-addr');
    const hudStatus = document.getElementById('hud-status');
    const nextBtn = document.getElementById('sim-next-btn');

    const mAccess = document.getElementById('metric-access');
    const mHitsMisses = document.getElementById('metric-hits-misses');
    const mHitRate = document.getElementById('metric-hitrate');
    const mCycles = document.getElementById('metric-cycles');
    const gaugeFill = document.getElementById('gauge-fill');
    const rackTag = document.getElementById('cache-rack-tag');

    let accesses = 0, hits = 0, misses = 0, cycles = 0;

    if (simScenario === 0) {
        // SCENARIO 0: Row-Major Traversal (Step 0 ~ 8)
        if (simStep === 0) {
            simRenderCodeView(1);
            anchor.innerText = "[Step 0] 프로그램 시작: 진입점 main() 실행 (L1 캐시 초기 상태)";
            badge.innerText = "INIT";
            badge.style.background = "#059669";
            badge.style.color = "#ffffff";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1000</span>';
            hudTarget.innerText = "-";
            hudAddr.innerText = "-";
            hudStatus.innerHTML = '<span style="color:var(--text-sub);">대기 중</span>';
            desc.innerText = "2차원 배열 행 우선(Row-Major) 순회 시작 전입니다. L1 데이터 캐시는 완전히 비어 있습니다.";
            rackTag.innerText = "CACHE COLD";
            renderCacheSlots([], -1, false);
            renderArrayGrid(-1, -1, []);
        } else if (simStep === 1) {
            simRenderCodeView(2);
            accesses = 1; misses = 1; cycles = 100;
            anchor.innerText = "[Step 1] arr[0][0] (@4000) 접근 ➔ L1 캐시 MISS! 메인 메모리에서 64B Line #0 일괄 로드 (+100 cyc)";
            badge.innerText = "CACHE MISS";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1004</span>';
            hudTarget.innerText = "arr[0][0]";
            hudAddr.innerHTML = '<span class="addr-chip addr-dram">@4000</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-amber); font-weight:800;">MISS (+100 cyc)</span>';
            desc.innerText = "@4000 번지가 캐시에 없어 DRAM 인출이 발생했습니다. 하지만 4바이트뿐 아니라 64바이트 Line #0(arr[0][0..15]) 전체가 L1 Slot 0에 통째로 올라옵니다.";
            rackTag.innerText = "SLOT 0 LOADED";
            const slots = [{ valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" }];
            renderCacheSlots(slots, 0, false);
            renderArrayGrid(0, 0, [0]);
        } else if (simStep === 2) {
            simRenderCodeView(3);
            accesses = 2; hits = 1; misses = 1; cycles = 101;
            anchor.innerText = "[Step 2] arr[0][1] (@4004) 접근 ➔ L1 캐시 HIT! (방금 함께 적재된 64B 라인에 상주, +1 cyc)";
            badge.innerText = "CACHE HIT";
            badge.style.background = "var(--accent-blue)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1008</span>';
            hudTarget.innerText = "arr[0][1]";
            hudAddr.innerHTML = '<span class="addr-chip addr-cache">@4004</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-blue); font-weight:800;">HIT! (+1 cyc)</span>';
            desc.innerText = "공간적 지역성(Spatial Locality)의 마법! 앞서 로드된 64바이트 캐시 라인에 arr[0][1]이 이미 담겨 있어 1사이클 만에 초고속 적중했습니다.";
            rackTag.innerText = "SLOT 0 HIT";
            const slots = [{ valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" }];
            renderCacheSlots(slots, 0, true);
            renderArrayGrid(0, 1, [0]);
        } else if (simStep === 3) {
            simRenderCodeView(4);
            accesses = 3; hits = 2; misses = 1; cycles = 102;
            anchor.innerText = "[Step 3] arr[0][2] (@4008) 접근 ➔ L1 캐시 HIT! (2회 연속 적중 달성)";
            badge.innerText = "CACHE HIT";
            badge.style.background = "var(--accent-blue)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1012</span>';
            hudTarget.innerText = "arr[0][2]";
            hudAddr.innerHTML = '<span class="addr-chip addr-cache">@4008</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-blue); font-weight:800;">HIT! (+1 cyc)</span>';
            desc.innerText = "L1 캐시 Slot 0에서 데이터를 즉시 읽어옵니다. CPU 코어 파이프라인 정지 없이 클럭 사이클이 낭비되지 않습니다.";
            rackTag.innerText = "SLOT 0 HIT";
            const slots = [{ valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" }];
            renderCacheSlots(slots, 0, true);
            renderArrayGrid(0, 2, [0]);
        } else if (simStep === 4) {
            simRenderCodeView(4);
            accesses = 4; hits = 3; misses = 1; cycles = 103;
            anchor.innerText = "[Step 4] arr[0][3] (@4012) 접근 ➔ L1 캐시 HIT! (0번 행 순회 3회 연속 적중 완료)";
            badge.innerText = "CACHE HIT";
            badge.style.background = "var(--accent-blue)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1016</span>';
            hudTarget.innerText = "arr[0][3]";
            hudAddr.innerHTML = '<span class="addr-chip addr-cache">@4012</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-blue); font-weight:800;">HIT! (+1 cyc)</span>';
            desc.innerText = "0번 행의 4개 원소를 읽는 동안 단 1번의 Cache Miss 이후 3번 연속 100% 적중(Hit Rate = 75%)을 기록했습니다.";
            rackTag.innerText = "ROW 0 HIT COMPLETED";
            const slots = [{ valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" }];
            renderCacheSlots(slots, 0, true);
            renderArrayGrid(0, 3, [0]);
        } else if (simStep === 5) {
            simRenderCodeView(5);
            accesses = 5; hits = 3; misses = 2; cycles = 203;
            anchor.innerText = "[Step 5] arr[1][0] (@4064) 접근 ➔ 1번 행 진입으로 L1 캐시 MISS! 새 64B Line #1 적재 (+100 cyc)";
            badge.innerText = "CACHE MISS";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1020</span>';
            hudTarget.innerText = "arr[1][0]";
            hudAddr.innerHTML = '<span class="addr-chip addr-dram">@4064</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-amber); font-weight:800;">MISS (+100 cyc)</span>';
            desc.innerText = "행 경계를 넘어 새 64B 캐시 라인 주소(@4064)에 도달했습니다. DRAM에서 Line #1을 L1 Slot 1에 새로 적재합니다.";
            rackTag.innerText = "SLOT 1 LOADED";
            const slots = [
                { valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" },
                { valid: true, tag: "@4064", range: "arr[1][0..15] (64B)" }
            ];
            renderCacheSlots(slots, 1, false);
            renderArrayGrid(1, 0, [0, 1]);
        } else if (simStep === 6) {
            simRenderCodeView(5);
            accesses = 6; hits = 4; misses = 2; cycles = 204;
            anchor.innerText = "[Step 6] arr[1][1] (@4068) 접근 ➔ L1 캐시 HIT! (Slot 1 적중, 공간 지역성 재발휘)";
            badge.innerText = "CACHE HIT";
            badge.style.background = "var(--accent-blue)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1024</span>';
            hudTarget.innerText = "arr[1][1]";
            hudAddr.innerHTML = '<span class="addr-chip addr-cache">@4068</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-blue); font-weight:800;">HIT! (+1 cyc)</span>';
            desc.innerText = "새로 올라온 Slot 1 캐시 라인 덕분에 다시 1사이클 적중 파이프라인이 재개됩니다.";
            rackTag.innerText = "SLOT 1 HIT";
            const slots = [
                { valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" },
                { valid: true, tag: "@4064", range: "arr[1][0..15] (64B)" }
            ];
            renderCacheSlots(slots, 1, true);
            renderArrayGrid(1, 1, [0, 1]);
        } else if (simStep === 7) {
            simRenderCodeView(6);
            accesses = 16; hits = 12; misses = 4; cycles = 412;
            anchor.innerText = "[Step 7] 나머지 원소 순회 완주 ➔ 연속 10회 HIT 발생 (총 16접근 중 Miss 4회, Hit 12회)";
            badge.innerText = "LOOP COMPLETE";
            badge.style.background = "var(--accent-green)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1028</span>';
            hudTarget.innerText = "arr[3][3]";
            hudAddr.innerHTML = '<span class="addr-chip addr-cache">@4204</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-green); font-weight:800;">TOTAL HIT 75.0%</span>';
            desc.innerText = "각 행(Row)마다 최초 1회씩만 Miss가 발생하고 나머지 원소들은 100% 적중하여 총 75.0% 적중률(실제 16개 단위에선 93.8%)을 달성했습니다.";
            rackTag.innerText = "4 SLOTS FULLY CACHED";
            const slots = [
                { valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" },
                { valid: true, tag: "@4064", range: "arr[1][0..15] (64B)" },
                { valid: true, tag: "@4128", range: "arr[2][0..15] (64B)" },
                { valid: true, tag: "@4192", range: "arr[3][0..15] (64B)" }
            ];
            renderCacheSlots(slots, 3, true);
            renderArrayGrid(3, 3, [0, 1, 2, 3]);
        } else {
            simRenderCodeView(8);
            accesses = 16; hits = 12; misses = 4; cycles = 412;
            anchor.innerText = "[Step 8] main() 정상 종료 ➔ Hit Rate ~93.8% 수준 달성! DRAM 접근 80% 이상 차단 성공";
            badge.innerText = "OPTIMAL SPEED";
            badge.style.background = "var(--accent-green)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1032</span>';
            hudTarget.innerText = "-";
            hudAddr.innerText = "-";
            hudStatus.innerHTML = '<span style="color:var(--accent-green); font-weight:800;">OPTIMAL</span>';
            desc.innerText = "행 우선 순회의 공간 지역성 극대화 효과를 확인했습니다. [처음부터 다시] 버튼을 누르면 초기 상태로 순환합니다.";
            rackTag.innerText = "SIM COMPLETED";
            const slots = [
                { valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" },
                { valid: true, tag: "@4064", range: "arr[1][0..15] (64B)" },
                { valid: true, tag: "@4128", range: "arr[2][0..15] (64B)" },
                { valid: true, tag: "@4192", range: "arr[3][0..15] (64B)" }
            ];
            renderCacheSlots(slots, -1, false);
            renderArrayGrid(-1, -1, [0, 1, 2, 3]);
        }
    } else if (simScenario === 1) {
        // SCENARIO 1: Column-Major Traversal (Step 0 ~ 7)
        if (simStep === 0) {
            simRenderCodeView(1);
            anchor.innerText = "[Step 0] 프로그램 시작: 진입점 main() 실행 (열 우선 순회 준비)";
            badge.innerText = "INIT";
            badge.style.background = "#059669";
            badge.style.color = "#ffffff";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1000</span>';
            hudTarget.innerText = "-";
            hudAddr.innerText = "-";
            hudStatus.innerHTML = '<span style="color:var(--text-sub);">대기 중</span>';
            desc.innerText = "열 우선(Column-Major) 순회를 시작합니다. 외부 루프가 열(c), 내부 루프가 행(r)이 되어 메모리를 세로로 건너뜁니다.";
            rackTag.innerText = "CACHE COLD";
            renderCacheSlots([], -1, false);
            renderArrayGrid(-1, -1, []);
        } else if (simStep === 1) {
            simRenderCodeView(2);
            accesses = 1; misses = 1; cycles = 100;
            anchor.innerText = "[Step 1] arr[0][0] (@4000) 접근 ➔ L1 캐시 MISS! 메인 메모리에서 Line #0 적재 (+100 cyc)";
            badge.innerText = "CACHE MISS";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1004</span>';
            hudTarget.innerText = "arr[0][0]";
            hudAddr.innerHTML = '<span class="addr-chip addr-dram">@4000</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-amber); font-weight:800;">MISS (+100 cyc)</span>';
            desc.innerText = "첫 번째 접근에서 Miss가 발생하여 64B Line #0이 적재되었습니다.";
            rackTag.innerText = "SLOT 0 LOADED";
            const slots = [{ valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" }];
            renderCacheSlots(slots, 0, false);
            renderArrayGrid(0, 0, [0]);
        } else if (simStep === 2) {
            simRenderCodeView(3);
            accesses = 2; misses = 2; cycles = 200;
            anchor.innerText = "[Step 2] arr[1][0] (@4064) 접근 ➔ 64B 스트라이드 점프! Line #0 데이터 버리고 또 MISS (+100 cyc)";
            badge.innerText = "CACHE MISS";
            badge.style.background = "var(--accent-rose)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1008</span>';
            hudTarget.innerText = "arr[1][0]";
            hudAddr.innerHTML = '<span class="addr-chip addr-dram">@4064</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-rose); font-weight:800;">MISS (+100 cyc)</span>';
            desc.innerText = "가로로 가지 않고 세로로 뛰어넘었습니다! 방금 적재한 Line #0의 15개 원소를 전혀 쓰지 못하고 또 DRAM 인출이 발생했습니다.";
            rackTag.innerText = "SLOT 1 LOADED (MISS)";
            const slots = [
                { valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" },
                { valid: true, tag: "@4064", range: "arr[1][0..15] (64B)" }
            ];
            renderCacheSlots(slots, 1, false);
            renderArrayGrid(1, 0, [0, 1]);
        } else if (simStep === 3) {
            simRenderCodeView(4);
            accesses = 3; misses = 3; cycles = 300;
            anchor.innerText = "[Step 3] arr[2][0] (@4128) 접근 ➔ 또 64B 점프! 공간 지역성 완전 상실로 연속 MISS (+100 cyc)";
            badge.innerText = "CACHE MISS";
            badge.style.background = "var(--accent-rose)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1012</span>';
            hudTarget.innerText = "arr[2][0]";
            hudAddr.innerHTML = '<span class="addr-chip addr-dram">@4128</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-rose); font-weight:800;">MISS (+100 cyc)</span>';
            desc.innerText = "3연속 Cache Miss! CPU 코어는 100 사이클씩 DRAM 응답을 기다리며 파이프라인 스톨 상태에 빠집니다.";
            rackTag.innerText = "SLOT 2 LOADED (MISS)";
            const slots = [
                { valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" },
                { valid: true, tag: "@4064", range: "arr[1][0..15] (64B)" },
                { valid: true, tag: "@4128", range: "arr[2][0..15] (64B)" }
            ];
            renderCacheSlots(slots, 2, false);
            renderArrayGrid(2, 0, [0, 1, 2]);
        } else if (simStep === 4) {
            simRenderCodeView(5);
            accesses = 4; misses = 4; cycles = 400;
            anchor.innerText = "[Step 4] arr[3][0] (@4192) 접근 ➔ 4회 연속 MISS 발생! 캐시 라인 내 15개 원소 완전 방치 (+100 cyc)";
            badge.innerText = "4x MISS";
            badge.style.background = "var(--accent-rose)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1016</span>';
            hudTarget.innerText = "arr[3][0]";
            hudAddr.innerHTML = '<span class="addr-chip addr-dram">@4192</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-rose); font-weight:800;">4x MISS (400 cyc)</span>';
            desc.innerText = "4개 원소를 읽는 데 4번 모두 Miss 발생! 공간 지역성이 0%로 무력화되었습니다.";
            rackTag.innerText = "ALL SLOTS DIRTY/STRIDED";
            const slots = [
                { valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" },
                { valid: true, tag: "@4064", range: "arr[1][0..15] (64B)" },
                { valid: true, tag: "@4128", range: "arr[2][0..15] (64B)" },
                { valid: true, tag: "@4192", range: "arr[3][0..15] (64B)" }
            ];
            renderCacheSlots(slots, 3, false);
            renderArrayGrid(3, 0, [0, 1, 2, 3]);
        } else if (simStep === 5) {
            simRenderCodeView(5);
            accesses = 5; misses = 5; cycles = 500;
            anchor.innerText = "[Step 5] 1열 순회 시작 arr[0][1] (@4004) ➔ 대규모 행렬이었다면 이전 라인 방출로 또 MISS!";
            badge.innerText = "THRASHING MISS";
            badge.style.background = "var(--accent-rose)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1020</span>';
            hudTarget.innerText = "arr[0][1]";
            hudAddr.innerHTML = '<span class="addr-chip addr-dram">@4004</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-rose); font-weight:800;">THRASHING</span>';
            desc.innerText = "실제 수만 행 단위의 대규모 2차원 배열에서는 첫 행으로 돌아왔을 때 이미 캐시 슬롯에서 밀려나(Evicted) 다시 Miss가 발생합니다(캐시 스래싱).";
            rackTag.innerText = "EVICTION / THRASHING";
            const slots = [
                { valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" },
                { valid: true, tag: "@4064", range: "arr[1][0..15] (64B)" },
                { valid: true, tag: "@4128", range: "arr[2][0..15] (64B)" },
                { valid: true, tag: "@4192", range: "arr[3][0..15] (64B)" }
            ];
            renderCacheSlots(slots, 0, false);
            renderArrayGrid(0, 1, [0, 1, 2, 3]);
        } else if (simStep === 6) {
            simRenderCodeView(6);
            accesses = 16; hits = 2; misses = 14; cycles = 1402;
            anchor.innerText = "[Step 6] 열 우선 순회 완료 ➔ 메모리 버스 대역폭 포화 및 1400+ 사이클 지연시간 폭증!";
            badge.innerText = "BUS STALL";
            badge.style.background = "var(--accent-rose)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1024</span>';
            hudTarget.innerText = "arr[3][3]";
            hudAddr.innerHTML = '<span class="addr-chip addr-dram">@4204</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-rose); font-weight:800;">HIT RATE 12.5%</span>';
            desc.innerText = "행 우선 순위(412 사이클) 대비 3.4배~10배 이상 지연시간이 폭증했습니다. 메모리 버스가 계속 포화 상태를 유지합니다.";
            rackTag.innerText = "BUS CONGESTION";
            const slots = [
                { valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" },
                { valid: true, tag: "@4064", range: "arr[1][0..15] (64B)" },
                { valid: true, tag: "@4128", range: "arr[2][0..15] (64B)" },
                { valid: true, tag: "@4192", range: "arr[3][0..15] (64B)" }
            ];
            renderCacheSlots(slots, 3, false);
            renderArrayGrid(3, 3, [0, 1, 2, 3]);
        } else {
            simRenderCodeView(8);
            accesses = 16; hits = 2; misses = 14; cycles = 1402;
            anchor.innerText = "[Step 7] main() 종료 ➔ Hit Rate ~12.5% 추락! 동일 알고리즘 대비 치명적인 성능 저하 확인";
            badge.innerText = "PERF DEGRADED";
            badge.style.background = "var(--accent-rose)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1028</span>';
            hudTarget.innerText = "-";
            hudAddr.innerText = "-";
            hudStatus.innerHTML = '<span style="color:var(--accent-rose); font-weight:800;">DEGRADED</span>';
            desc.innerText = "열 우선 순회의 치명적인 캐시 파괴 효과를 확인했습니다. [처음부터 다시] 버튼을 눌러 다시 관찰할 수 있습니다.";
            rackTag.innerText = "SIM COMPLETED";
            const slots = [
                { valid: true, tag: "@4000", range: "arr[0][0..15] (64B)" },
                { valid: true, tag: "@4064", range: "arr[1][0..15] (64B)" },
                { valid: true, tag: "@4128", range: "arr[2][0..15] (64B)" },
                { valid: true, tag: "@4192", range: "arr[3][0..15] (64B)" }
            ];
            renderCacheSlots(slots, -1, false);
            renderArrayGrid(-1, -1, [0, 1, 2, 3]);
        }
    } else {
        // SCENARIO 2: Temporal Locality Loop (Step 0 ~ 7)
        if (simStep === 0) {
            simRenderCodeView(1);
            anchor.innerText = "[Step 0] 프로그램 시작: 진입점 main() 실행 (SP: @8000)";
            badge.innerText = "INIT";
            badge.style.background = "#059669";
            badge.style.color = "#ffffff";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1000</span>';
            hudTarget.innerText = "-";
            hudAddr.innerText = "-";
            hudStatus.innerHTML = '<span style="color:var(--text-sub);">대기 중</span>';
            desc.innerText = "시간적 지역성(Temporal Locality) 루프를 관찰합니다. 동일한 변수(포인터 주소)를 반복 접근할 때 캐시의 동작을 시뮬레이션합니다.";
            rackTag.innerText = "CACHE COLD";
            renderCacheSlots([], -1, false);
            renderArrayGrid(-1, -1, []);
        } else if (simStep === 1) {
            simRenderCodeView(2);
            anchor.innerText = "[Step 1] 지역 변수 sum 할당 (스택 번지 @8000, ptr = &sum)";
            badge.innerText = "ALLOC STACK";
            badge.style.background = "var(--accent-purple)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1004</span>';
            hudTarget.innerText = "sum";
            hudAddr.innerHTML = '<span class="addr-chip addr-stack">@8000</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-purple); font-weight:700;">STACK ALLOC</span>';
            desc.innerText = "스택 프레임 내에 변수 sum(@8000)이 생성되고 포인터 ptr이 이를 가리킵니다.";
            rackTag.innerText = "STACK ALLOCATED";
            renderCacheSlots([], -1, false);
            renderArrayGrid(-1, -1, []);
        } else if (simStep === 2) {
            simRenderCodeView(3);
            accesses = 1; misses = 1; cycles = 100;
            anchor.innerText = "[Step 2] *ptr (@8000) 최초 읽기/쓰기 ➔ L1 캐시 MISS! 메인 메모리에서 스택 라인 적재 (+100 cyc)";
            badge.innerText = "CACHE MISS";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1008</span>';
            hudTarget.innerText = "*ptr";
            hudAddr.innerHTML = '<span class="addr-chip addr-stack">@8000</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-amber); font-weight:800;">MISS (+100 cyc)</span>';
            desc.innerText = "첫 번째 루프 실행 시 sum 주소가 캐시에 없어 Miss가 발생하고 L1 Slot 0에 적재됩니다.";
            rackTag.innerText = "SLOT 0 LOADED (STACK)";
            const slots = [{ valid: true, tag: "@8000", range: "Stack Frame sum (64B)" }];
            renderCacheSlots(slots, 0, false);
            renderArrayGrid(-1, -1, []);
        } else if (simStep === 3) {
            simRenderCodeView(4);
            accesses = 2; hits = 1; misses = 1; cycles = 101;
            anchor.innerText = "[Step 3] *ptr (@8000) 2회차 재참조 ➔ 시간적 지역성 100% 발휘! L1 캐시 HIT (+1 cyc)";
            badge.innerText = "CACHE HIT";
            badge.style.background = "var(--accent-blue)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1012</span>';
            hudTarget.innerText = "*ptr";
            hudAddr.innerHTML = '<span class="addr-chip addr-cache">@8000</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-blue); font-weight:800;">HIT! (+1 cyc)</span>';
            desc.innerText = "방금 썼던 변수를 다시 접근하므로 L1 Slot 0에서 1사이클 만에 즉시 적중합니다.";
            rackTag.innerText = "SLOT 0 HIT";
            const slots = [{ valid: true, tag: "@8000", range: "Stack Frame sum (64B)" }];
            renderCacheSlots(slots, 0, true);
            renderArrayGrid(-1, -1, []);
        } else if (simStep === 4) {
            simRenderCodeView(4);
            accesses = 3; hits = 2; misses = 1; cycles = 102;
            anchor.innerText = "[Step 4] *ptr (@8000) 3회차 재참조 ➔ L1 캐시 최상위 상주로 1 사이클 유지";
            badge.innerText = "CACHE HIT";
            badge.style.background = "var(--accent-blue)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1012</span>';
            hudTarget.innerText = "*ptr";
            hudAddr.innerHTML = '<span class="addr-chip addr-cache">@8000</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-blue); font-weight:800;">HIT! (+1 cyc)</span>';
            desc.innerText = "시간적 지역성 덕분에 루프가 도는 동안 캐시 라인이 계속 살아있어 DRAM 버스를 전혀 건드리지 않습니다.";
            rackTag.innerText = "SLOT 0 HIT";
            const slots = [{ valid: true, tag: "@8000", range: "Stack Frame sum (64B)" }];
            renderCacheSlots(slots, 0, true);
            renderArrayGrid(-1, -1, []);
        } else if (simStep === 5) {
            simRenderCodeView(4);
            accesses = 4; hits = 3; misses = 1; cycles = 103;
            anchor.innerText = "[Step 5] *ptr (@8000) 4회차 재참조 ➔ 3회 연속 적중 달성 (Hit Rate 75% 상승)";
            badge.innerText = "CACHE HIT";
            badge.style.background = "var(--accent-blue)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1012</span>';
            hudTarget.innerText = "*ptr";
            hudAddr.innerHTML = '<span class="addr-chip addr-cache">@8000</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-blue); font-weight:800;">HIT! (+1 cyc)</span>';
            desc.innerText = "연속된 적중으로 평균 접근 지연시간이 DRAM의 1/100 수준으로 수렴합니다.";
            rackTag.innerText = "SLOT 0 HIT";
            const slots = [{ valid: true, tag: "@8000", range: "Stack Frame sum (64B)" }];
            renderCacheSlots(slots, 0, true);
            renderArrayGrid(-1, -1, []);
        } else if (simStep === 6) {
            simRenderCodeView(5);
            accesses = 1000; hits = 999; misses = 1; cycles = 1099;
            anchor.innerText = "[Step 6] 1,000회 루프 완주 ➔ 누적 999회 HIT (적중률 99.9%, 레지스터급 초고속 연산 달성)";
            badge.innerText = "99.9% HIT";
            badge.style.background = "var(--accent-green)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1016</span>';
            hudTarget.innerText = "*ptr";
            hudAddr.innerHTML = '<span class="addr-chip addr-cache">@8000</span>';
            hudStatus.innerHTML = '<span style="color:var(--accent-green); font-weight:800;">HIT RATE 99.9%</span>';
            desc.innerText = "1,000번의 반복 중 최초 단 1번만 Miss가 발생하고 999번 모두 L1 캐시에서 1사이클에 처리되었습니다. 평균 레이턴시는 약 1.1사이클입니다!";
            rackTag.innerText = "TEMPORAL LOCALITY 99.9%";
            const slots = [{ valid: true, tag: "@8000", range: "Stack Frame sum (64B)" }];
            renderCacheSlots(slots, 0, true);
            renderArrayGrid(-1, -1, []);
        } else {
            simRenderCodeView(7);
            accesses = 1000; hits = 999; misses = 1; cycles = 1099;
            anchor.innerText = "[Step 7] main() 정상 종료 ➔ 시간적 지역성의 강력한 캐시 가속 효과 검증 완료";
            badge.innerText = "SIM COMPLETED";
            badge.style.background = "var(--accent-green)";
            badge.style.color = "var(--d-on-accent)";
            hudPc.innerHTML = '<span class="addr-chip addr-code">@1020</span>';
            hudTarget.innerText = "-";
            hudAddr.innerText = "-";
            hudStatus.innerHTML = '<span style="color:var(--accent-green); font-weight:800;">COMPLETED</span>';
            desc.innerText = "동일 변수 재참조가 만들어내는 극적인 성능 향상을 확인했습니다. [처음부터 다시] 버튼을 누르면 초기 상태로 순환합니다.";
            rackTag.innerText = "SIM COMPLETED";
            const slots = [{ valid: true, tag: "@8000", range: "Stack Frame sum (64B)" }];
            renderCacheSlots(slots, -1, false);
            renderArrayGrid(-1, -1, []);
        }
    }

    // Metrics Update
    mAccess.innerText = accesses;
    mHitsMisses.innerHTML = `<span style="color:var(--accent-blue);">${hits}</span> / <span style="color:var(--accent-rose);">${misses}</span>`;
    const rate = accesses > 0 ? ((hits / accesses) * 100).toFixed(1) : "0.0";
    mHitRate.innerText = `${rate}%`;
    mCycles.innerText = `${cycles} cyc`;
    gaugeFill.style.width = `${rate}%`;

    const currentMax = SCENARIOS[simScenario].maxStep;
    document.getElementById('sim-prev-btn').disabled = (simStep === 0);

    if (simStep === currentMax) {
        nextBtn.disabled = false;
        nextBtn.innerHTML = "🔄 처음부터 다시 (Step 0)";
        nextBtn.style.background = "#4f46e5";
        nextBtn.style.color = "#ffffff";
    } else {
        nextBtn.disabled = false;
        nextBtn.innerHTML = "▶ 다음 단계 (Next)";
        nextBtn.style.background = "#059669";
        nextBtn.style.color = "#ffffff";
    }
}

function simNext() {
    const currentMax = SCENARIOS[simScenario].maxStep;
    if (simStep < currentMax) {
        simStep++;
    } else {
        simStep = 0;
    }
    simRender();
}

function simPrev() {
    if (simStep > 0) {
        simStep--;
        simRender();
    }
}

function simReset() {
    simStopAuto();
    simStep = 0;
    simRender();
}

function simToggleAuto() {
    if (simAutoTimer) {
        simStopAuto();
    } else {
        document.getElementById('sim-auto-btn').innerText = "⏸ 정지";
        simAutoTimer = setInterval(() => {
            simNext();
        }, 2000);
    }
}

function stopCycleAuto() {
    if (simAutoTimer) {
        clearInterval(simAutoTimer);
        simAutoTimer = null;
        document.getElementById('sim-auto-btn').innerText = "▶▶ 자동";
    }
}
const simStopAuto = stopCycleAuto;

window.addEventListener('load', () => {
    updateSlide();
});
