let currentSlide = 1;
const totalSlides = 4;

let simScenario = 0;
let simStep = 0;
let simAutoTimer = null;

// Scenarios definition
const SCENARIOS = [
    {
        title: "이상적인 5단 파이프라인 (No Hazard)",
        maxStep: 9,
        code: [
            { text: "// 1. 이상적 파이프라인 (No Hazard: 완전 독립 연산)", hint: "" },
            { text: "int a = b + c;   // 1000: add  x0, x1, x2", hint: "// Step 1: I1 IF 인출" },
            { text: "int d = e - f;   // 1004: sub  x3, x4, x5", hint: "// Step 2: I2 IF 인출" },
            { text: "int g = h * k;   // 1008: mul  x6, x7, x8", hint: "// Step 3: I3 IF 인출" },
            { text: "int m = n | p;   // 1012: orr  x9, x10, x11", hint: "// Step 4: I4 IF 인출" },
            { text: "int q = r + s;   // 1016: add  x12, x13, x14", hint: "// Step 5: I5 IF 인출 (완전 충전!)" },
            { text: "// --- 파이프라인 배출 (Drain) ---", hint: "// Step 6~8: 매 사이클 1명령 완료" },
            { text: "return q;        // 1020: ret", hint: "// Step 9: 5개 완주 (IPC ~1.0 달성)" }
        ],
        instLabels: ["I1: add x0", "I2: sub x3", "I3: mul x6", "I4: orr x9", "I5: add x12"],
        steps: [
            {
                cycle: 0, pc: 1000, activeLine: 1, retired: 0, status: "IDLE",
                anchor: "Cycle 0 // 대기 상태: 파이프라인이 비어 있으며 첫 명령어(PC @1000) 인출 대기 중",
                event: "⚡ 파이프라인 대기: 클럭 펄스를 주면 첫 번째 명령어가 인출(IF)됩니다",
                eventClass: "",
                rack: { if: "-", id: "-", ex: "-", mem: "-", wb: "-" },
                matrix: [
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 1, pc: 1004, activeLine: 1, retired: 0, status: "FILL",
                anchor: "Cycle 1 // IF 단계: I1(add x0) 명령어 인출 완료. PC는 4바이트 증가하여 @1004로 전진",
                event: "🚀 [FETCH] I1(add x0) I-Cache에서 인출 ➔ IF/ID 레지스터로 래치",
                eventClass: "ev-steady",
                rack: { if: "I1: add x0", id: "-", ex: "-", mem: "-", wb: "-" },
                matrix: [
                    ["IF","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 2, pc: 1008, activeLine: 2, retired: 0, status: "FILL",
                anchor: "Cycle 2 // I1은 ID(해독)로 이동, I2(sub x3)가 IF로 진입. 두 유닛이 동시 병렬 가동",
                event: "🚀 [PARALLEL] I1 해독(ID)과 동시에 I2 인출(IF) 진행",
                eventClass: "ev-steady",
                rack: { if: "I2: sub x3", id: "I1: add x0", ex: "-", mem: "-", wb: "-" },
                matrix: [
                    ["IF","ID","-","-","-","-","-","-","-"],
                    ["-","IF","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 3, pc: 1012, activeLine: 3, retired: 0, status: "FILL",
                anchor: "Cycle 3 // I1은 ALU 연산(EX) 시작, I2는 해독(ID), I3(mul x6)이 인출(IF) 진입",
                event: "🚀 [PARALLEL] 3개 하드웨어 유닛(EX, ID, IF) 동시 포화 가동 중",
                eventClass: "ev-steady",
                rack: { if: "I3: mul x6", id: "I2: sub x3", ex: "I1: add x0", mem: "-", wb: "-" },
                matrix: [
                    ["IF","ID","EX","-","-","-","-","-","-"],
                    ["-","IF","ID","-","-","-","-","-","-"],
                    ["-","-","IF","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 4, pc: 1016, activeLine: 4, retired: 0, status: "FILL",
                anchor: "Cycle 4 // I1 메모리 단계(MEM), I2 EX 연산, I3 ID, I4 IF 진입",
                event: "🚀 [PARALLEL] 4개 명령어 동시 중첩 실행 (하드웨어 가동률 80%)",
                eventClass: "ev-steady",
                rack: { if: "I4: orr x9", id: "I3: mul x6", ex: "I2: sub x3", mem: "I1: add x0", wb: "-" },
                matrix: [
                    ["IF","ID","EX","MEM","-","-","-","-","-"],
                    ["-","IF","ID","EX","-","-","-","-","-"],
                    ["-","-","IF","ID","-","-","-","-","-"],
                    ["-","-","-","IF","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 5, pc: 1020, activeLine: 5, retired: 1, status: "STEADY",
                anchor: "Cycle 5 // 🎉 [파이프라인 완전 충전] 5개 스테이지 100% 가동! I1(add x0) WB 완료",
                event: "🎉 [FULL PIPELINE] 5개 스테이지 완전 포화! I1 레지스터 쓰기(WB) 은퇴 완료!",
                eventClass: "ev-steady",
                rack: { if: "I5: add x12", id: "I4: orr x9", ex: "I3: mul x6", mem: "I2: sub x3", wb: "I1: add x0" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","-","-","-","-"],
                    ["-","-","IF","ID","EX","-","-","-","-"],
                    ["-","-","-","IF","ID","-","-","-","-"],
                    ["-","-","-","-","IF","-","-","-","-"]
                ]
            },
            {
                cycle: 6, pc: 1020, activeLine: 6, retired: 2, status: "STEADY",
                anchor: "Cycle 6 // [Steady State] I2(sub x3) WB 완료! 매 사이클마다 1개 명령어씩 완료",
                event: "🚀 [STEADY STATE] I2 WB 완료! 이상적 Throughput = 매 사이클 1명령 배출!",
                eventClass: "ev-steady",
                rack: { if: "-", id: "I5: add x12", ex: "I4: orr x9", mem: "I3: mul x6", wb: "I2: sub x3" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","WB","-","-","-"],
                    ["-","-","IF","ID","EX","MEM","-","-","-"],
                    ["-","-","-","IF","ID","EX","-","-","-"],
                    ["-","-","-","-","IF","ID","-","-","-"]
                ]
            },
            {
                cycle: 7, pc: 1020, activeLine: 6, retired: 3, status: "DRAIN",
                anchor: "Cycle 7 // I3(mul x6) WB 완료! 하드웨어 파이프라인이 후속 명령어들을 순차 배출",
                event: "🚀 [DRAIN] I3 WB 완료! 잔여 명령어들이 파이프라인을 통과 중",
                eventClass: "ev-steady",
                rack: { if: "-", id: "-", ex: "I5: add x12", mem: "I4: orr x9", wb: "I3: mul x6" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","WB","-","-","-"],
                    ["-","-","IF","ID","EX","MEM","WB","-","-"],
                    ["-","-","-","IF","ID","EX","MEM","-","-"],
                    ["-","-","-","-","IF","ID","EX","-","-"]
                ]
            },
            {
                cycle: 8, pc: 1020, activeLine: 6, retired: 4, status: "DRAIN",
                anchor: "Cycle 8 // I4(orr x9) WB 완료! 파이프라인 마무리 단계",
                event: "🚀 [DRAIN] I4 WB 완료! 마지막 명령어 I5가 MEM 단계 통과",
                eventClass: "ev-steady",
                rack: { if: "-", id: "-", ex: "-", mem: "I5: add x12", wb: "I4: orr x9" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","WB","-","-","-"],
                    ["-","-","IF","ID","EX","MEM","WB","-","-"],
                    ["-","-","-","IF","ID","EX","MEM","WB","-"],
                    ["-","-","-","-","IF","ID","EX","MEM","-"]
                ]
            },
            {
                cycle: 9, pc: 1020, activeLine: 7, retired: 5, status: "DONE",
                anchor: "Cycle 9 // 🏁 [실행 완료] 총 5개 명령어 9사이클 완주! 정상 상태 시 매 사이클 1명령 완료(Throughput ~5배 극대화)",
                event: "🏁 [EXECUTION DONE] 5개 명령어 완주! 순차 실행(25사이클) 대비 2.8배 속도 달성!",
                eventClass: "ev-steady",
                rack: { if: "-", id: "-", ex: "-", mem: "-", wb: "I5: add x12" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","WB","-","-","-"],
                    ["-","-","IF","ID","EX","MEM","WB","-","-"],
                    ["-","-","-","IF","ID","EX","MEM","WB","-"],
                    ["-","-","-","-","IF","ID","EX","MEM","WB"]
                ]
            }
        ]
    },
    {
        title: "데이터 해저드 & 포워딩 (RAW Bypass)",
        maxStep: 8,
        code: [
            { text: "// 2. 데이터 해저드와 포워딩 (RAW Dependency)", hint: "" },
            { text: "int x = a + b;   // 1000: add  x0, x1, x2  [x0 생성]", hint: "// Step 1: I1 IF 인출" },
            { text: "int y = x - c;   // 1004: sub  x3, x0, x4  [x0 읽기: RAW!]", hint: "// Step 2: I2 IF 인출" },
            { text: "int z = y * 2;   // 1008: mul  x5, x3, #2  [x3 읽기: RAW!]", hint: "// Step 3: I3 IF 인출" },
            { text: "int w = z + 1;   // 1012: add  x6, x5, #1  [x5 읽기: RAW!]", hint: "// Step 4: I4 IF 인출" },
            { text: "// --- 포워딩 바이패스로 Stall 0사이클 해결 ---", hint: "// Step 5~7: EX 출력을 다음 EX MUX로 직결" },
            { text: "return w;        // 1016: ret", hint: "// Step 8: 0클럭 지연 완주" }
        ],
        instLabels: ["I1: add x0", "I2: sub x3", "I3: mul x5", "I4: add x6", "-"],
        steps: [
            {
                cycle: 0, pc: 1000, activeLine: 1, retired: 0, status: "IDLE",
                anchor: "Cycle 0 // 대기: RAW(Read-After-Write) 데이터 종속성을 가진 연산 시퀀스 준비",
                event: "⚡ 데이터 해저드 테스트: 앞선 명령어의 결과가 레지스터에 기록되기 전에 뒷 명령어가 읽으려 함",
                eventClass: "",
                rack: { if: "-", id: "-", ex: "-", mem: "-", wb: "-" },
                matrix: [
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 1, pc: 1004, activeLine: 1, retired: 0, status: "FILL",
                anchor: "Cycle 1 // IF: I1(add x0) 인출. x1과 x2를 더해 x0에 저장할 예정",
                event: "🚀 [FETCH] I1(add x0) 인출 진행",
                eventClass: "ev-steady",
                rack: { if: "I1: add x0", id: "-", ex: "-", mem: "-", wb: "-" },
                matrix: [
                    ["IF","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 2, pc: 1008, activeLine: 2, retired: 0, status: "FILL",
                anchor: "Cycle 2 // I1 ID(해독), I2 IF 인출. I2는 x0 값이 필요하지만 아직 x0는 계산조차 안 됨!",
                event: "⚠️ [DEPENDENCY] I2는 x0를 원하지만 x0는 사이클 5(WB)에나 기록됨",
                eventClass: "",
                rack: { if: "I2: sub x3", id: "I1: add x0", ex: "-", mem: "-", wb: "-" },
                matrix: [
                    ["IF","ID","-","-","-","-","-","-","-"],
                    ["-","IF","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 3, pc: 1012, activeLine: 3, retired: 0, status: "HAZARD_DETECTED",
                anchor: "Cycle 3 // I1이 EX 단계에서 x0 = x1 + x2 연산 완료! I2는 ID 단계에서 RAW 해저드(x0 미기록) 감지",
                event: "⚠️ [RAW HAZARD] I2가 x0를 요구! 하드웨어 포워딩 유닛이 EX 출력을 감지",
                eventClass: "",
                rack: { if: "I3: mul x5", id: "I2: sub x3", ex: "I1: add x0", mem: "-", wb: "-" },
                matrix: [
                    ["IF","ID","EX","-","-","-","-","-","-"],
                    ["-","IF","ID","-","-","-","-","-","-"],
                    ["-","-","IF","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 4, pc: 1016, activeLine: 4, retired: 0, status: "FORWARD",
                anchor: "Cycle 4 // ⚡ [하드웨어 포워딩 발동!] I1의 EX/MEM 레지스터 출력(x0)이 I2의 EX 입력 MUX로 직결 바이패스! Stall 0사이클!",
                event: "⚡ [FORWARDING ACTIVE] EX/MEM(x0) ➔ EX(I2 ALU In) 실시간 직결 바이패스! Stall = 0!",
                eventClass: "ev-forward",
                rack: { if: "I4: add x6", id: "I3: mul x5", ex: "I2: sub [FWD]", mem: "I1: add x0", wb: "-" },
                matrix: [
                    ["IF","ID","EX","MEM","-","-","-","-","-"],
                    ["-","IF","ID","EX","-","-","-","-","-"],
                    ["-","-","IF","ID","-","-","-","-","-"],
                    ["-","-","-","IF","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 5, pc: 1020, activeLine: 4, retired: 1, status: "FORWARD",
                anchor: "Cycle 5 // ⚡ [2차 포워딩 발동!] I2의 연산 결과(x3)가 다음 I3의 EX 입력으로 연속 직결 바이패스! I1 WB 완료",
                event: "⚡ [FORWARDING ACTIVE] EX/MEM(x3) ➔ EX(I3 ALU In) 연속 직결 바이패스!",
                eventClass: "ev-forward",
                rack: { if: "-", id: "I4: add x6", ex: "I3: mul [FWD]", mem: "I2: sub x3", wb: "I1: add x0" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","-","-","-","-"],
                    ["-","-","IF","ID","EX","-","-","-","-"],
                    ["-","-","-","IF","ID","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 6, pc: 1020, activeLine: 5, retired: 2, status: "FORWARD",
                anchor: "Cycle 6 // ⚡ [3차 포워딩 발동!] I3 결과(x5)가 I4의 EX 입력으로 직결! I2 WB 완료",
                event: "⚡ [FORWARDING ACTIVE] EX/MEM(x5) ➔ EX(I4 ALU In) 직결 바이패스!",
                eventClass: "ev-forward",
                rack: { if: "-", id: "-", ex: "I4: add [FWD]", mem: "I3: mul x5", wb: "I2: sub x3" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","WB","-","-","-"],
                    ["-","-","IF","ID","EX","MEM","-","-","-"],
                    ["-","-","-","IF","ID","EX","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 7, pc: 1020, activeLine: 6, retired: 3, status: "DRAIN",
                anchor: "Cycle 7 // I3 WB 완료. 포워딩 유닛 덕분에 단 1클럭의 정지(Stall)도 없이 연속 실행 완주",
                event: "🚀 [DRAIN] I3 은퇴 완료, I4 메모리 단계 통과 중",
                eventClass: "ev-steady",
                rack: { if: "-", id: "-", ex: "-", mem: "I4: add x6", wb: "I3: mul x5" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","WB","-","-","-"],
                    ["-","-","IF","ID","EX","MEM","WB","-","-"],
                    ["-","-","-","IF","ID","EX","MEM","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 8, pc: 1020, activeLine: 6, retired: 4, status: "DONE",
                anchor: "Cycle 8 // 🏁 [포워딩 완료] 포워딩 회로가 없었다면 6사이클 이상 Stall 되었을 RAW 종속성을 0클럭 지연으로 완벽 해결!",
                event: "🏁 [HAZARD RESOLVED] 포워딩 덕분에 0사이클 버블로 4개 연산 완주 완료!",
                eventClass: "ev-steady",
                rack: { if: "-", id: "-", ex: "-", mem: "-", wb: "I4: add x6" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","WB","-","-","-"],
                    ["-","-","IF","ID","EX","MEM","WB","-","-"],
                    ["-","-","-","IF","ID","EX","MEM","WB","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            }
        ]
    },
    {
        title: "분기 예측 실패 & 플러시 (Flush Penalty)",
        maxStep: 9,
        code: [
            { text: "// 3. 분기 예측 실패와 파이프라인 플러시", hint: "" },
            { text: "if (flag == 0) { // 1000: cmp  x0, #0", hint: "// Step 1: I1(cmp) IF 인출" },
            { text: "                 // 1004: b.eq @1020 [예측: Not Taken]", hint: "// Step 2: I2(b.eq) IF 인출" },
            { text: "    x = a + 1;   // 1008: add  x1, x2, #1 [잘못 투입!]", hint: "// Step 3: 투기적 인출 진행" },
            { text: "    y = b - 1;   // 1012: sub  x3, x4, #1 [잘못 투입!]", hint: "// Step 4: 분기 참 판정 ➔ 오예측 감지!" },
            { text: "}                // 1016: b    @1028", hint: "// Step 5: 🚨 파이프라인 플러시 발동!" },
            { text: "// target:", hint: "" },
            { text: "z = c * 2;       // 1020: mul  x5, x6, #2 [실제 타겟!]", hint: "// Step 6~9: @1020 재인출 및 완주" }
        ],
        instLabels: ["I1: cmp x0", "I2: b.eq", "I3: add x1", "I4: sub x3", "I5: mul @1020"],
        steps: [
            {
                cycle: 0, pc: 1000, activeLine: 1, retired: 0, status: "IDLE",
                anchor: "Cycle 0 // 대기: if 조건 분기문 실행 준비 (분기 예측기: Not-Taken으로 기본 예측)",
                event: "⚡ 제어 해저드 테스트: 분기 판정 전 투기적 실행과 예측 실패 시 플러시 페널티 관찰",
                eventClass: "",
                rack: { if: "-", id: "-", ex: "-", mem: "-", wb: "-" },
                matrix: [
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 1, pc: 1004, activeLine: 1, retired: 0, status: "FILL",
                anchor: "Cycle 1 // IF: I1(cmp x0, #0) 인출. PC는 @1004로 전진",
                event: "🚀 [FETCH] I1(cmp x0) 인출 진행",
                eventClass: "ev-steady",
                rack: { if: "I1: cmp x0", id: "-", ex: "-", mem: "-", wb: "-" },
                matrix: [
                    ["IF","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 2, pc: 1008, activeLine: 2, retired: 0, status: "FILL",
                anchor: "Cycle 2 // I1 ID 해독, I2(b.eq @1020) IF 인출. 분기 예측기 작동!",
                event: "🔮 [BRANCH PREDICT] 분기 예측기가 'Not Taken(분기 안 함)'으로 기본 추측!",
                eventClass: "",
                rack: { if: "I2: b.eq", id: "I1: cmp x0", ex: "-", mem: "-", wb: "-" },
                matrix: [
                    ["IF","ID","-","-","-","-","-","-","-"],
                    ["-","IF","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 3, pc: 1012, activeLine: 3, retired: 0, status: "SPECULATIVE",
                anchor: "Cycle 3 // 🔮 [투기적 실행] 예측대로 PC @1008의 I3(add x1)를 파이프라인에 선제 투입!",
                event: "🔮 [SPECULATIVE FETCH] Predictor: Not Taken ➔ I3(add x1) 투기적 인출 진행",
                eventClass: "",
                rack: { if: "I3: add x1", id: "I2: b.eq", ex: "I1: cmp x0", mem: "-", wb: "-" },
                matrix: [
                    ["IF","ID","EX","-","-","-","-","-","-"],
                    ["-","IF","ID","-","-","-","-","-","-"],
                    ["-","-","IF","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 4, pc: 1016, activeLine: 4, retired: 0, status: "MISPREDICT",
                anchor: "Cycle 4 // 💥 [분기 예측 실패 감지!] I2가 EX 단계에서 분기 조건(Zero Flag=1) 판정! '분기 실행(Taken)'으로 판명!",
                event: "💥 [MISPREDICTION DETECTED] b.eq Taken! 실제 목표는 @1020 (투기적 투입 실패!)",
                eventClass: "ev-flush",
                rack: { if: "I4: sub x3", id: "I3: add x1", ex: "I2: b.eq", mem: "I1: cmp x0", wb: "-" },
                matrix: [
                    ["IF","ID","EX","MEM","-","-","-","-","-"],
                    ["-","IF","ID","EX","-","-","-","-","-"],
                    ["-","-","IF","ID","-","-","-","-","-"],
                    ["-","-","-","IF","-","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 5, pc: 1020, activeLine: 7, retired: 1, status: "FLUSH",
                anchor: "Cycle 5 // 🚨 [파이프라인 플러시(FLUSH)!] 잘못 들어온 I3, I4를 즉각 NOP 버블로 소각! PC를 @1020으로 강제 복구!",
                event: "🚨 [PIPELINE FLUSH] 잘못 인출된 명령어 NOP 소각 & PC ➔ @1020 강제 리셋!",
                eventClass: "ev-flush",
                rack: { if: "NOP (Bubble)", id: "NOP (Bubble)", ex: "NOP (Bubble)", mem: "I2: b.eq", wb: "I1: cmp x0" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","-","-","-","-"],
                    ["-","-","IF","ID","NOP","-","-","-","-"],
                    ["-","-","-","IF","NOP","-","-","-","-"],
                    ["-","-","-","-","-","-","-","-","-"]
                ]
            },
            {
                cycle: 6, pc: 1024, activeLine: 7, retired: 2, status: "PENALTY",
                anchor: "Cycle 6 // ⏱️ [페널티 사이클] 플러시 버블이 지나가고 실제 타겟 I5(mul x5)가 비로소 IF로 진입 (3사이클 페널티)",
                event: "⏱️ [PENALTY CYCLE] 분기 오예측 버블 통과 중 (-3 사이클 낭비)",
                eventClass: "ev-flush",
                rack: { if: "I5: mul @1020", id: "NOP (Bubble)", ex: "NOP (Bubble)", mem: "NOP", wb: "I2: b.eq" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","WB","-","-","-"],
                    ["-","-","IF","ID","NOP","-","-","-","-"],
                    ["-","-","-","IF","NOP","-","-","-","-"],
                    ["-","-","-","-","-","IF","-","-","-"]
                ]
            },
            {
                cycle: 7, pc: 1024, activeLine: 7, retired: 2, status: "RECOVER",
                anchor: "Cycle 7 // I5(mul x5) ID 해독 진행. 파이프라인이 다시 정상 궤도를 회복하기 시작",
                event: "🚀 [RECOVERING] I5 해독 진행 중",
                eventClass: "ev-steady",
                rack: { if: "-", id: "I5: mul @1020", ex: "NOP", mem: "NOP", wb: "-" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","WB","-","-","-"],
                    ["-","-","IF","ID","NOP","-","-","-","-"],
                    ["-","-","-","IF","NOP","-","-","-","-"],
                    ["-","-","-","-","-","IF","ID","-","-"]
                ]
            },
            {
                cycle: 8, pc: 1024, activeLine: 7, retired: 2, status: "RECOVER",
                anchor: "Cycle 8 // I5 EX 연산 수행 (x5 = x6 * 2)",
                event: "🚀 [RECOVERING] I5 ALU 연산 중",
                eventClass: "ev-steady",
                rack: { if: "-", id: "-", ex: "I5: mul @1020", mem: "NOP", wb: "-" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","WB","-","-","-"],
                    ["-","-","IF","ID","NOP","-","-","-","-"],
                    ["-","-","-","IF","NOP","-","-","-","-"],
                    ["-","-","-","-","-","IF","ID","EX","-"]
                ]
            },
            {
                cycle: 9, pc: 1024, activeLine: 7, retired: 3, status: "DONE",
                anchor: "Cycle 9 // 🏁 [플러시 복구 완료] I5 WB 완료! 단 1번의 분기 오예측으로 인해 3사이클이 낭비되고 IPC가 급락함을 확인",
                event: "🏁 [FLUSH PENALTY DEMO DONE] 오예측 페널티로 인해 IPC가 0.33으로 급락!",
                eventClass: "ev-steady",
                rack: { if: "-", id: "-", ex: "-", mem: "-", wb: "I5: mul @1020" },
                matrix: [
                    ["IF","ID","EX","MEM","WB","-","-","-","-"],
                    ["-","IF","ID","EX","MEM","WB","-","-","-"],
                    ["-","-","IF","ID","NOP","-","-","-","-"],
                    ["-","-","-","IF","NOP","-","-","-","-"],
                    ["-","-","-","-","-","IF","ID","EX","WB"]
                ]
            }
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
            codeHtml = codeHtml.replace(/\b(int|void|return|if)\b/g, '<span class="tok-kw">$1</span>');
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

function renderMatrix(currCycle, matrixData, instLabels) {
    const container = document.getElementById('cycle-matrix-content');
    let html = '';

    // Header row: C1 to C9
    html += `<div class="matrix-row" style="margin-bottom: 2px;">
        <span class="m-inst-label" style="color:var(--text-muted);">INSTRUCTION</span>`;
    for (let c = 1; c <= 9; ++c) {
        const isColActive = (c === currCycle);
        html += `<span class="m-head-col ${isColActive ? 'active-col' : ''}">C${c}</span>`;
    }
    html += `</div>`;

    // Data rows (5 insts)
    for (let i = 0; i < 5; ++i) {
        const label = instLabels[i] || `I${i+1}`;
        html += `<div class="matrix-row">
            <span class="m-inst-label" title="${escapeHtml(label)}">${escapeHtml(label)}</span>`;

        for (let c = 0; c < 9; ++c) {
            const st = matrixData[i][c] || "-";
            const isColActive = ((c + 1) === currCycle && st !== "-");
            let cellClass = "m-cell";
            if (st === "IF") cellClass += " mc-if";
            else if (st === "ID") cellClass += " mc-id";
            else if (st === "EX") cellClass += " mc-ex";
            else if (st === "MEM") cellClass += " mc-mem";
            else if (st === "WB") cellClass += " mc-wb";
            else if (st === "NOP") cellClass += " mc-flush";

            if (isColActive) cellClass += " current-cycle";

            html += `<div class="${cellClass}">${st}</div>`;
        }
        html += `</div>`;
    }

    container.innerHTML = html;
}

function simRender() {
    const sc = SCENARIOS[simScenario];
    const maxStep = sc.maxStep;
    const stepData = sc.steps[simStep];

    // 1. Anchor & Badge
    document.getElementById('sim-anchor').innerText = stepData.anchor;
    const badge = document.getElementById('sim-badge');
    badge.innerText = stepData.status;

    if (stepData.status === "FORWARD") {
        badge.style.background = "var(--accent-cyan)";
        badge.style.color = "var(--d-on-accent)";
    } else if (stepData.status === "FLUSH" || stepData.status === "MISPREDICT") {
        badge.style.background = "var(--accent-rose)";
        badge.style.color = "var(--d-on-accent)";
    } else if (stepData.status === "STEADY" || stepData.status === "DONE") {
        badge.style.background = "var(--accent-green)";
        badge.style.color = "var(--d-on-accent)";
    } else {
        badge.style.background = "var(--accent-primary)";
        badge.style.color = "var(--d-on-accent)";
    }

    // 2. Code View
    simRenderCodeView(stepData.activeLine);

    // 3. Hardware HUD
    document.getElementById('hud-cycle').innerText = `${stepData.cycle} cyc`;
    document.getElementById('hud-pc').innerText = `@${stepData.pc}`;
    document.getElementById('hud-status').innerText = stepData.status;
    document.getElementById('hud-retired').innerText = `${stepData.retired} / 5`;

    // 4. Buttons
    document.getElementById('sim-prev-btn').disabled = (simStep === 0);
    const nextBtn = document.getElementById('sim-next-btn');
    if (simStep === maxStep) {
        nextBtn.innerText = "🔄 처음부터 다시 (Step 0)";
        nextBtn.classList.remove('primary');
    } else {
        nextBtn.innerText = "다음 단계 (Next) ▶";
        nextBtn.classList.add('primary');
    }

    // 5. Event Banner
    const evBanner = document.getElementById('sim-event-banner');
    evBanner.innerHTML = `<span>${stepData.event}</span>`;
    evBanner.className = `event-banner ${stepData.eventClass || ''}`;

    // 6. Pipeline Rack
    const r = stepData.rack;
    document.getElementById('rack-if-inst').innerText = r.if;
    document.getElementById('rack-id-inst').innerText = r.id;
    document.getElementById('rack-ex-inst').innerText = r.ex;
    document.getElementById('rack-mem-inst').innerText = r.mem;
    document.getElementById('rack-wb-inst').innerText = r.wb;

    const rackEx = document.getElementById('rack-ex');
    rackEx.classList.toggle('fwd-highlight', stepData.status === "FORWARD");

    const rackIf = document.getElementById('rack-if');
    const rackId = document.getElementById('rack-id');
    const isFlush = (stepData.status === "FLUSH" || stepData.status === "MISPREDICT");
    rackIf.classList.toggle('flush-highlight', isFlush);
    rackId.classList.toggle('flush-highlight', isFlush);

    // 7. Cycle Matrix
    document.getElementById('matrix-curr-cycle').innerText = `Current: Cycle ${stepData.cycle}`;
    renderMatrix(stepData.cycle, stepData.matrix, sc.instLabels);

    // 8. Metrics
    const cycles = stepData.cycle;
    const retired = stepData.retired;
    const ipc = cycles > 0 ? (retired / cycles).toFixed(2) : "0.00";
    const ipcPercent = Math.min(100, Math.round((parseFloat(ipc) / 1.0) * 100));

    document.getElementById('metric-cycles').innerText = cycles;
    document.getElementById('metric-retired').innerText = retired;
    document.getElementById('metric-ipc').innerText = ipc;
    document.getElementById('metric-pct').innerText = `${ipcPercent}%`;
    document.getElementById('gauge-fill').style.width = `${ipcPercent}%`;
}

function simNext() {
    const sc = SCENARIOS[simScenario];
    if (simStep >= sc.maxStep) {
        simStep = 0; // Pure cyclical loop
    } else {
        simStep++;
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
    simStep = 0;
    simStopAuto();
    simRender();
}

function simToggleAuto() {
    if (simAutoTimer) {
        simStopAuto();
    } else {
        simAutoTimer = setInterval(() => {
            const sc = SCENARIOS[simScenario];
            if (simStep >= sc.maxStep) {
                simReset();
            } else {
                simNext();
            }
        }, 1200);
        document.getElementById('sim-auto-btn').innerText = "⏸ 정지";
        document.getElementById('sim-auto-btn').style.borderColor = "var(--accent-primary)";
    }
}

function simStopAuto() {
    if (simAutoTimer) {
        clearInterval(simAutoTimer);
        simAutoTimer = null;
        const autoBtn = document.getElementById('sim-auto-btn');
        if (autoBtn) {
            autoBtn.innerText = "▶ 자동";
            autoBtn.style.borderColor = "";
        }
    }
}

// Init
updateSlide();
