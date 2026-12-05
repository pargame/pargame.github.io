let currentSlide = 1;
const totalSlides = 4;
let simScenario = 0;
let simStep = 0;
let simAutoTimer = null;
const simMaxStep = 3;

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

function simRender(triggerPacket = false) {
    const anchor = document.getElementById('sim-anchor');
    const badge = document.getElementById('sim-badge');
    const desc = document.getElementById('sim-desc');
    const hudVa = document.getElementById('hud-va');
    const hudTlb = document.getElementById('hud-tlb');
    const hudVpn = document.getElementById('hud-vpn');
    const hudPa = document.getElementById('hud-pa');
    const stageVa = document.getElementById('stage-va-val');
    const stageTlb = document.getElementById('stage-tlb-val');
    const stageTable = document.getElementById('stage-table-val');
    const stagePa = document.getElementById('stage-pa-val');
    const fDesc = document.getElementById('sim-formula-desc');
    const nextBtn = document.getElementById('sim-next-btn');

    if (simScenario === 0) {
        // 시나리오 1: 정상 변환 (TLB Miss ➔ Table Walk ➔ Hit)
        hudVa.innerHTML = '<span class="addr-chip addr-va">@5120</span>';
        hudVpn.innerText = "Page 5";
        stageVa.innerHTML = '<span class="addr-chip addr-va">@5120</span> <span style="font-size:0.72rem; color:var(--text-sub);">(Page 5 + 120)</span>';
        fDesc.innerHTML = 'Page 5가 물리 Frame 2에 매핑 ➔ <b>PA = Frame 2(@2000) + 120 = @2120</b>';

        if (simStep === 0) {
            anchor.innerText = "대기 중: [다음 단계]를 눌러 주소 변환을 시작하세요";
            badge.innerText = "READY";
            badge.style.background = "#0284c7";
            badge.style.color = "#ffffff";
            hudTlb.innerText = "조회 대기";
            hudPa.innerText = "대기 중...";
            stageTlb.innerHTML = '<span class="val-card">비어있음 (최초 접근)</span>';
            stageTable.innerHTML = '<span class="val-card">(순회 대기)</span>';
            stagePa.innerHTML = '<span class="addr-chip addr-pa">대기 중</span>';
            desc.innerText = "가상 주소 5,120번지(@5120)에 접근합니다. 상위 번호 Page 5와 하위 오프셋 120으로 분해됩니다.";
            nextBtn.innerHTML = "▶ 다음 단계 (Next)";
        } else if (simStep === 1) {
            anchor.innerText = "1단계: MMU 내부 TLB 캐시 조회 ➔ Miss! (변환 기록 없음)";
            badge.innerText = "TLB MISS";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            hudTlb.innerText = "Miss! (Table Walk 필요)";
            stageTlb.innerHTML = '<span class="val-card" style="color:var(--accent-amber); border-color:var(--accent-amber);">TLB Miss! (0.5ns)</span>';
            stageTable.innerHTML = '<span class="val-card">RAM 순회 시작...</span>';
            desc.innerText = "MMU 내부 초고속 SRAM 캐시(TLB)에 Page 5 매핑이 없어 Miss가 발생합니다. DRAM 페이지 테이블 순회(Table Walk)를 시작합니다.";
            nextBtn.innerHTML = "▶ 다음 단계 (Next)";
            if (triggerPacket) launchPacket('box-va', 'box-tlb', 'VA @5120', 'var(--d-purple)', 'var(--d-on-accent)');
        } else if (simStep === 2) {
            anchor.innerText = "2단계: RAM 페이지 테이블 순회 ➔ Page 5는 물리 Frame 2에 매핑 확인 & TLB 캐시 등록!";
            badge.innerText = "TABLE HIT";
            badge.style.background = "var(--accent-green)";
            badge.style.color = "var(--d-on-accent)";
            hudTlb.innerText = "TLB 갱신됨 (Page 5 ➔ Frame 2)";
            stageTable.innerHTML = '<span class="val-card" style="color:var(--accent-green); border-color:var(--accent-green);"><span class="val-card">Frame 2</span> 확인 완료 (Valid=1)</span>';
            stageTlb.innerHTML = '<span class="val-card" style="color:var(--accent-blue); border-color:var(--accent-blue);">Page 5 ➔ Frame 2 등록됨</span>';
            desc.innerText = "RAM 페이지 테이블 엔트리(PTE)에서 Page 5가 물리 Frame 2에 상주함을 확인했습니다. 이후 초고속 조회를 위해 MMU TLB에 기록합니다.";
            nextBtn.innerHTML = "▶ 다음 단계 (Next)";
            if (triggerPacket) launchPacket('box-tlb', 'box-table', 'Table Walk', 'var(--d-amber)', 'var(--d-on-accent)');
        } else {
            anchor.innerText = "3단계: 최종 물리 주소 확정! Frame 2(@2000) + 120 = @2120 데이터 인출 완료";
            badge.innerText = "SUCCESS";
            badge.style.background = "var(--accent-green)";
            badge.style.color = "var(--d-on-accent)";
            hudPa.innerHTML = '<span class="addr-chip addr-pa">@2120</span>';
            stagePa.innerHTML = '<span class="val-card">Frame 2</span> <span class="addr-chip addr-pa">⚡ PA @2120</span> <span style="font-size:0.72rem; color:var(--text-sub);">(Frame 2 + 120)</span>';
            desc.innerText = "물리 Frame 2의 시작 번지(@2000)에 오프셋 120이 결합되어 물리 RAM 주소 2,120번지(@2120)에서 데이터를 성공적으로 인출합니다.";
            nextBtn.innerHTML = "처음부터 다시 시작 ↺";
            if (triggerPacket) launchPacket('box-table', 'box-pa', 'PA @2120', 'var(--d-green)', 'var(--d-on-accent)');
        }
    } else if (simScenario === 1) {
        // 시나리오 2: 요구 페이징 (Page Fault ➔ 동적 프레임 할당)
        hudVa.innerHTML = '<span class="addr-chip addr-va">@7120</span>';
        hudVpn.innerText = "Page 7";
        stageVa.innerHTML = '<span class="addr-chip addr-va">@7120</span> <span style="font-size:0.72rem; color:var(--text-sub);">(Page 7 + 120)</span>';
        fDesc.innerHTML = 'Page 7 미할당 ➔ <b>Page Fault 예외 ➔ 커널 동적 Frame 4 할당 ➔ PA @4120</b>';

        if (simStep === 0) {
            anchor.innerText = "대기 중: 미할당 힙 주소(@7120) 최초 접근";
            badge.innerText = "READY";
            badge.style.background = "#0284c7";
            badge.style.color = "#ffffff";
            hudTlb.innerText = "비어있음";
            hudPa.innerText = "대기 중...";
            stageTlb.innerHTML = '<span class="val-card">비어있음</span>';
            stageTable.innerHTML = '<span class="val-card">(미할당: Valid=0)</span>';
            stagePa.innerHTML = '<span class="addr-chip addr-pa">대기 중</span>';
            desc.innerText = "malloc으로 예약되었으나 아직 물리 메모리가 매핑되지 않은(Valid=0) 7,120번지에 접근합니다.";
            nextBtn.innerHTML = "▶ 다음 단계 (Next)";
        } else if (simStep === 1) {
            anchor.innerText = "1단계: TLB Miss 후 Valid=0 감지 ➔ CPU MMU가 Page Fault 하드웨어 예외 발생!";
            badge.innerText = "PAGE FAULT";
            badge.style.background = "var(--accent-rose)";
            badge.style.color = "var(--d-on-accent)";
            hudTlb.innerText = "Miss!";
            stageTlb.innerHTML = '<span class="val-card" style="color:var(--accent-amber);">TLB Miss</span>';
            stageTable.innerHTML = '<span class="val-card" style="color:var(--accent-rose); border-color:var(--accent-rose);">Page Fault! (Valid=0)</span>';
            desc.innerText = "PTE의 Valid=0을 감지한 MMU가 명령어를 즉시 일시 중단하고 커널 Page Fault 핸들러로 제어권을 넘깁니다.";
            nextBtn.innerHTML = "▶ 다음 단계 (Next)";
            if (triggerPacket) launchPacket('box-va', 'box-tlb', 'VA @7120', 'var(--d-purple)', 'var(--d-on-accent)');
        } else if (simStep === 2) {
            anchor.innerText = "2단계: OS 커널이 0으로 초기화된 빈 물리 Frame 4를 할당 및 PTE·TLB 갱신";
            badge.innerText = "OS ALLOC";
            badge.style.background = "var(--accent-green)";
            badge.style.color = "var(--d-on-accent)";
            stageTable.innerHTML = '<span class="val-card" style="color:var(--accent-green); border-color:var(--accent-green);"><span class="val-card">Frame 4</span> 할당 완료 (Valid=1)</span>';
            stageTlb.innerHTML = '<span class="val-card" style="color:var(--accent-blue); border-color:var(--accent-blue);">Page 7 ➔ Frame 4 갱신됨</span>';
            desc.innerText = "OS는 정상적인 힙 접근임을 검증하고 빈 물리 Frame 4를 즉석 할당하여 페이지 테이블을 Valid=1로 갱신합니다.";
            nextBtn.innerHTML = "▶ 다음 단계 (Next)";
            if (triggerPacket) launchPacket('box-table', 'box-tlb', 'PTE 갱신', 'var(--d-green)', 'var(--d-on-accent)');
        } else {
            anchor.innerText = "3단계: 실패했던 명령어를 재실행하여 물리 주소 @4120에 쓰기 성공!";
            badge.innerText = "RE-EXEC OK";
            badge.style.background = "var(--accent-green)";
            badge.style.color = "var(--d-on-accent)";
            hudPa.innerHTML = '<span class="addr-chip addr-pa">@4120</span>';
            stagePa.innerHTML = '<span class="val-card">Frame 4</span> <span class="addr-chip addr-pa">⚡ PA @4120</span> <span style="font-size:0.72rem; color:var(--text-sub);">(Frame 4 + 120)</span>';
            desc.innerText = "커널이 제어권을 복귀시키면 CPU는 방금 실패했던 명령어를 다시 실행하여 물리 메모리 4,120번지에 정상적으로 값을 기록합니다.";
            nextBtn.innerHTML = "처음부터 다시 시작 ↺";
            if (triggerPacket) launchPacket('box-table', 'box-pa', 'PA @4120', 'var(--d-green)', 'var(--d-on-accent)');
        }
    } else {
        // 시나리오 3: 프로세스 격리 (동일 주소 @5120 분리 검증)
        hudVpn.innerText = "Page 5";
        fDesc.innerHTML = '동일 VA @5120 접근 ➔ <b>Proc A는 Frame 2(@2120), Proc B는 Frame 7(@7120)로 완벽 분리</b>';

        if (simStep === 0) {
            anchor.innerText = "대기 중: 컨텍스트 스위칭(Context Switch) 메모리 격리 시나리오";
            badge.innerText = "READY";
            badge.style.background = "#0284c7";
            badge.style.color = "#ffffff";
            hudVa.innerHTML = 'Proc A <span class="addr-chip addr-va">@5120</span>';
            hudTlb.innerText = "Proc A 활성";
            hudPa.innerHTML = '<span class="addr-chip addr-pa">@2120</span>';
            stageVa.innerHTML = 'Proc A의 <span class="addr-chip addr-va">@5120</span>';
            stageTlb.innerHTML = '<span class="val-card">Proc A TLB 활성</span>';
            stageTable.innerHTML = '<span class="val-card">Proc A 페이지 테이블: Frame 2 매핑</span>';
            stagePa.innerHTML = '<span class="val-card">Frame 2</span> <span class="addr-chip addr-pa">@2120</span> (값: 42 보관)';
            desc.innerText = "프로세스 A와 B가 동일한 가상 주소 5,120번지(@5120)를 사용할 때 하드웨어가 이를 어떻게 분리하는지 관찰합니다.";
            nextBtn.innerHTML = "▶ 다음 단계 (Next)";
        } else if (simStep === 1) {
            anchor.innerText = "1단계: OS가 프로세스 B로 전환 ➔ TTBR0/CR3 레지스터를 B의 페이지 테이블로 교체 (TLB 플러시)";
            badge.innerText = "SWITCH TO B";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            hudVa.innerHTML = 'Proc B <span class="addr-chip addr-va" style="color:var(--accent-amber); border-color:var(--accent-amber);">@5120</span>';
            hudTlb.innerText = "TLB 플러시 / ASID 교체";
            hudPa.innerText = "대기 중...";
            stageVa.innerHTML = 'Proc B의 <span class="addr-chip addr-va" style="color:var(--accent-amber); border-color:var(--accent-amber);">@5120</span>';
            stageTlb.innerHTML = '<span class="val-card" style="color:var(--accent-amber);">TLB 플러시 (ASID 분리)</span>';
            stageTable.innerHTML = '<span class="val-card" style="color:var(--accent-amber); border-color:var(--accent-amber);">Proc B 페이지 테이블로 전환 완료</span>';
            stagePa.innerHTML = '<span class="addr-chip addr-pa">대기 중</span>';
            desc.innerText = "OS가 CPU 제어 레지스터(ARM64 TTBR0_EL1 / x86-64 CR3)를 프로세스 B의 페이지 테이블 주소로 갱신하여 주소 변환 기준점을 교체합니다.";
            nextBtn.innerHTML = "▶ 다음 단계 (Next)";
            if (triggerPacket) launchPacket('box-va', 'box-table', 'TTBR0/CR3 교체', 'var(--d-amber)', 'var(--d-on-accent)');
        } else if (simStep === 2) {
            anchor.innerText = "2단계: [Proc B] 동일 가상 주소에 99 쓰기 ➔ 물리 Frame 7(@7120)에 안전 분리!";
            badge.innerText = "PROC B WRITE";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            hudPa.innerHTML = '<span class="addr-chip addr-pa" style="color:var(--accent-amber); border-color:var(--accent-amber);">@7120 (B)</span>';
            stageTable.innerHTML = '<span class="val-card" style="color:var(--accent-amber);"><span class="val-card">Frame 7</span> 매핑 (Proc B)</span>';
            stagePa.innerHTML = '<span class="val-card" style="color:var(--accent-amber); border-color:var(--accent-amber);">Frame 7</span> <span class="addr-chip addr-pa" style="color:var(--accent-amber); border-color:var(--accent-amber);">@7120</span>: 99 기록 (A의 42 보존)';
            desc.innerText = "B가 동일한 5,120번지에 99를 써도 교체된 페이지 테이블에 의해 A와 완전히 분리된 물리 Frame 7에 안전하게 기록됩니다.";
            nextBtn.innerHTML = "▶ 다음 단계 (Next)";
            if (triggerPacket) launchPacket('box-table', 'box-pa', 'B: 99 쓰기', 'var(--d-amber)', 'var(--d-on-accent)');
        } else {
            anchor.innerText = "3단계: [Proc A 복귀] 다시 읽어도 42 그대로! 완벽한 하드웨어 격리 증명";
            badge.innerText = "PERFECT ISOLATION";
            badge.style.background = "var(--accent-green)";
            badge.style.color = "var(--d-on-accent)";
            hudVa.innerHTML = 'Proc A <span class="addr-chip addr-va">@5120</span>';
            hudPa.innerHTML = '<span class="addr-chip addr-pa">@2120 (A)</span>';
            stageVa.innerHTML = 'Proc A의 <span class="addr-chip addr-va">@5120</span>';
            stageTlb.innerHTML = '<span class="val-card">Proc A 매핑 복원</span>';
            stageTable.innerHTML = '<span class="val-card">Proc A 페이지 테이블 복귀</span>';
            stagePa.innerHTML = '<span class="val-card">Frame 2</span> <span class="addr-chip addr-pa">@2120</span>: 42 그대로 불변!';
            desc.innerText = "다시 A로 복귀하여 값을 읽으면 42가 그대로 유지됩니다. 프로세스 B가 어떤 값을 쓰든 A의 메모리는 완벽하게 보호됩니다.";
            nextBtn.innerHTML = "처음부터 다시 시작 ↺";
            if (triggerPacket) launchPacket('box-table', 'box-pa', 'A: 42 불변', 'var(--d-green)', 'var(--d-on-accent)');
        }
    }

    document.getElementById('sim-prev-btn').disabled = (simStep === 0);
}

function simNext() {
    if (simStep < simMaxStep) {
        simStep++;
        simRender(true);
    } else {
        simReset();
    }
}

function simPrev() {
    if (simStep > 0) {
        simStep--;
        simRender(false);
    }
}

function simReset() {
    simStopAuto();
    simStep = 0;
    simRender(false);
}

function simToggleAuto() {
    if (simAutoTimer) {
        simStopAuto();
    } else {
        document.getElementById('sim-auto-btn').innerText = "⏸ 정지";
        simAutoTimer = setInterval(() => {
            simNext();
        }, 2200);
    }
}

function simStopAuto() {
    if (simAutoTimer) {
        clearInterval(simAutoTimer);
        simAutoTimer = null;
        document.getElementById('sim-auto-btn').innerText = "▶▶ 자동";
    }
}

function launchPacket(fromId, toId, text, bg, color) {
    const p = document.getElementById('sim-packet');
    const stage = document.getElementById('paging-stage');
    const from = document.getElementById(fromId);
    const to = document.getElementById(toId);
    if (!p || !stage || !from || !to) return;

    const sRect = stage.getBoundingClientRect();
    const fRect = from.getBoundingClientRect();
    const tRect = to.getBoundingClientRect();

    const fromX = (fRect.left + fRect.width / 2) - sRect.left;
    const fromY = (fRect.top + fRect.height / 2) - sRect.top;
    const toX = (tRect.left + tRect.width / 2) - sRect.left;
    const toY = (tRect.top + tRect.height / 2) - sRect.top;

    p.style.transition = 'none';
    p.style.left = fromX + 'px';
    p.style.top = fromY + 'px';
    p.style.background = bg;
    p.style.color = color;
    p.innerText = text;
    p.style.opacity = '0';
    void p.offsetWidth;

    p.style.transition = 'left 0.55s cubic-bezier(0.2, 0.8, 0.2, 1), top 0.55s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.2s ease';
    p.style.opacity = '1';
    p.style.left = toX + 'px';
    p.style.top = toY + 'px';

    setTimeout(() => {
        p.style.transition = 'opacity 0.2s ease';
        p.style.opacity = '0';
    }, 600);
}

window.addEventListener('load', () => {
    updateSlide();
});
