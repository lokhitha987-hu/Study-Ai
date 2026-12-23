import uuid
from datetime import datetime, timedelta, timezone


def _iso_days_ago(days: int, hour: int = 10) -> str:
    dt = datetime.now(timezone.utc) - timedelta(days=days)
    dt = dt.replace(hour=hour, minute=0, second=0, microsecond=0)
    return dt.isoformat()


def _date_offset(days: int) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).strftime("%Y-%m-%d")


def _new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10]}"


def build_user_seed(user_id: str) -> dict:
    """Create a rich, realistic academic dataset scoped to a user_id."""
    mat_bio_id = _new_id("mat")
    mat_cs_id = _new_id("mat")
    mat_econ_id = _new_id("mat")

    materials = [
        {
            "id": mat_bio_id,
            "user_id": user_id,
            "title": "Cellular Respiration & Oxidative Phosphorylation",
            "subject": "Biology",
            "topic": "Oxidative Phosphorylation",
            "style": "exam_prep",
            "source_type": "notes",
            "raw_text": (
                "Oxidative phosphorylation takes place across the inner mitochondrial membrane and couples "
                "the electron transport chain (Complexes I-IV) to ATP synthesis via ATP synthase. NADH and "
                "FADH2 donate high-energy electrons, releasing energy used to pump protons (H+) from the "
                "mitochondrial matrix into the intermembrane space. This establishes an electrochemical "
                "proton-motive force. Protons flow back down their gradient through ATP synthase (chemiosmosis), "
                "driving phosphorylation of ADP to ATP. Oxygen is the final electron acceptor at Complex IV, "
                "forming water. Cyanide blocks Complex IV, halting both electron flow and ATP generation."
            ),
            "summary": {
                "overview": (
                    "Oxidative phosphorylation is the final aerobic stage of cellular respiration, converting "
                    "energy stored in NADH and FADH2 into roughly 26-28 ATP per glucose molecule through the "
                    "electron transport chain and chemiosmosis across the inner mitochondrial membrane."
                ),
                "takeaways": [
                    "Complexes I, III, and IV pump H+ ions into the intermembrane space to build the proton-motive force.",
                    "FADH2 enters at Complex II (bypassing Complex I), yielding less ATP per molecule than NADH.",
                    "Oxygen serves as the terminal electron acceptor at Complex IV, combining with electrons and H+ to form H2O.",
                    "ATP synthase harnesses proton flow back into the matrix to phosphorylate ADP into ATP.",
                    "Uncouplers collapse the proton gradient, dissipating energy as heat instead of synthesizing ATP."
                ],
                "key_terms": [
                    {"term": "Proton-Motive Force", "definition": "Electrochemical gradient of H+ ions across the inner mitochondrial membrane."},
                    {"term": "Chemiosmosis", "definition": "Movement of protons down their gradient through ATP synthase to produce ATP."},
                    {"term": "Complex IV", "definition": "Cytochrome c oxidase; transfers electrons to O2 to produce water."},
                    {"term": "ATP Yield", "definition": "Approximately 2.5 ATP per NADH and 1.5 ATP per FADH2."}
                ],
                "exam_tips": [
                    "Know why inhibiting O2 or Complex IV stops the entire chain and the citric acid cycle indirectly.",
                    "Distinguish substrate-level phosphorylation (glycolysis/Krebs) from oxidative phosphorylation."
                ]
            },
            "ai_mode": "seed",
            "created_at": _iso_days_ago(5, 14),
        },
        {
            "id": mat_cs_id,
            "user_id": user_id,
            "title": "Dynamic Programming & Memoization",
            "subject": "Computer Science",
            "topic": "Dynamic Programming",
            "style": "executive",
            "source_type": "notes",
            "raw_text": (
                "Dynamic Programming (DP) solves complex problems exhibiting optimal substructure and overlapping "
                "subproblems. Top-down DP uses recursion plus memoization (caching computed states). Bottom-up DP "
                "uses tabulation, iteratively filling a table from base cases upward. Classic examples include "
                "0/1 Knapsack, Longest Common Subsequence (LCS), Edit Distance, and Coin Change. Space optimization "
                "often reduces 2D tables to 1D rolling arrays when transitions depend only on the previous row."
            ),
            "summary": {
                "overview": (
                    "Dynamic Programming transforms exponential brute-force recursion into polynomial-time algorithms "
                    "by caching results of overlapping subproblems and leveraging optimal substructure."
                ),
                "takeaways": [
                    "Verify two properties before using DP: optimal substructure and overlapping subproblems.",
                    "Top-down memoization writes naturally from recurrence relations; bottom-up tabulation avoids recursion overhead.",
                    "Define state parameters clearly, then write the transition equation and base cases.",
                    "Rolling arrays frequently shrink space complexity from O(n*m) down to O(m)."
                ],
                "key_terms": [
                    {"term": "Memoization", "definition": "Top-down caching technique storing outputs of expensive recursive calls."},
                    {"term": "Tabulation", "definition": "Bottom-up iterative construction of a DP table from base cases."},
                    {"term": "Optimal Substructure", "definition": "An optimal solution to the problem contains optimal solutions to subproblems."}
                ],
                "exam_tips": [
                    "Always trace the base case boundary (index 0 or empty string) to avoid off-by-one bugs.",
                    "State both time and space complexity in terms of number of states times transition cost."
                ]
            },
            "ai_mode": "seed",
            "created_at": _iso_days_ago(3, 11),
        },
        {
            "id": mat_econ_id,
            "user_id": user_id,
            "title": "Price Elasticity & Market Equilibrium",
            "subject": "Microeconomics",
            "topic": "Price Elasticity",
            "style": "bullet",
            "source_type": "notes",
            "raw_text": (
                "Price elasticity of demand measures the responsiveness of quantity demanded to a change in price: "
                "Ed = (% change in Qd) / (% change in P). Demand is elastic when |Ed| > 1, inelastic when |Ed| < 1, "
                "and unit elastic when |Ed| = 1. Determinants include availability of substitutes, necessity vs luxury, "
                "share of income, and time horizon. Total revenue moves inversely with price under elastic demand "
                "and directly with price under inelastic demand."
            ),
            "summary": {
                "overview": (
                    "Price elasticity quantifies how sharply buyers and sellers adjust quantities when prices change, "
                    "governing tax incidence, revenue optimization, and deadweight loss in markets."
                ),
                "takeaways": [
                    "Elastic demand (|Ed| > 1) means raising price lowers total revenue.",
                    "Inelastic demand (|Ed| < 1) means raising price raises total revenue.",
                    "More substitutes and longer time horizons make demand more elastic.",
                    "The less elastic side of the market bears a larger share of any per-unit tax."
                ],
                "key_terms": [
                    {"term": "Elastic Demand", "definition": "Quantity demanded changes proportionally more than price (|Ed| > 1)."},
                    {"term": "Tax Incidence", "definition": "Distribution of tax burden between buyers and sellers based on relative elasticity."},
                    {"term": "Deadweight Loss", "definition": "Loss in total surplus when market output falls below the efficient equilibrium."}
                ],
                "exam_tips": [
                    "Use the midpoint method when computing percentage changes between two points on a curve."
                ]
            },
            "ai_mode": "seed",
            "created_at": _iso_days_ago(2, 16),
        },
    ]

    deck_bio_id = _new_id("deck")
    deck_cs_id = _new_id("deck")
    deck_econ_id = _new_id("deck")

    today = datetime.now(timezone.utc).date()

    decks = [
        {
            "id": deck_bio_id,
            "user_id": user_id,
            "title": "Oxidative Phosphorylation & ETC",
            "subject": "Biology",
            "topic": "Oxidative Phosphorylation",
            "material_id": mat_bio_id,
            "description": "High-yield cards covering Complexes I-IV, proton-motive force, ATP synthase, and inhibitors.",
            "created_at": _iso_days_ago(5, 15),
            "cards": [
                {
                    "id": _new_id("card"),
                    "front": "What is the final electron acceptor in the mitochondrial electron transport chain?",
                    "back": "Molecular oxygen (O2) at Complex IV, combining with electrons and protons to form H2O.",
                    "hint": "Occurs at cytochrome c oxidase.",
                    "ease": 2.3,
                    "interval": 1,
                    "repetitions": 1,
                    "due_date": today.isoformat(),
                    "last_quality": 2,
                    "last_reviewed": _iso_days_ago(1, 9),
                },
                {
                    "id": _new_id("card"),
                    "front": "Why does FADH2 yield less ATP than NADH during oxidative phosphorylation?",
                    "back": "FADH2 donates electrons to Complex II instead of Complex I, so fewer protons are pumped into the intermembrane space.",
                    "hint": "Compare Complexes I and II.",
                    "ease": 2.1,
                    "interval": 1,
                    "repetitions": 0,
                    "due_date": today.isoformat(),
                    "last_quality": 2,
                    "last_reviewed": _iso_days_ago(1, 9),
                },
                {
                    "id": _new_id("card"),
                    "front": "How do uncoupling proteins (like thermogenin) affect ATP production and body temperature?",
                    "back": "They allow H+ ions to bypass ATP synthase back into the matrix, decreasing ATP synthesis and releasing energy as heat.",
                    "hint": "Think brown adipose tissue.",
                    "ease": 2.4,
                    "interval": 1,
                    "repetitions": 1,
                    "due_date": (today - timedelta(days=1)).isoformat(),
                    "last_quality": 3,
                    "last_reviewed": _iso_days_ago(2, 10),
                },
                {
                    "id": _new_id("card"),
                    "front": "What are the approximate ATP yields per NADH and per FADH2?",
                    "back": "About 2.5 ATP per NADH and 1.5 ATP per FADH2.",
                    "hint": "Half-integer modern textbook values.",
                    "ease": 2.5,
                    "interval": 3,
                    "repetitions": 2,
                    "due_date": (today + timedelta(days=1)).isoformat(),
                    "last_quality": 4,
                    "last_reviewed": _iso_days_ago(2, 12),
                },
            ],
        },
        {
            "id": deck_cs_id,
            "user_id": user_id,
            "title": "Dynamic Programming Essentials",
            "subject": "Computer Science",
            "topic": "Dynamic Programming",
            "material_id": mat_cs_id,
            "description": "Core DP concepts, state transitions, memoization vs tabulation, and space optimizations.",
            "created_at": _iso_days_ago(3, 12),
            "cards": [
                {
                    "id": _new_id("card"),
                    "front": "Which two problem properties indicate Dynamic Programming can be applied?",
                    "back": "Optimal substructure and overlapping subproblems.",
                    "hint": "Both must hold for DP to beat divide-and-conquer.",
                    "ease": 2.7,
                    "interval": 6,
                    "repetitions": 3,
                    "due_date": (today + timedelta(days=3)).isoformat(),
                    "last_quality": 4,
                    "last_reviewed": _iso_days_ago(3, 14),
                },
                {
                    "id": _new_id("card"),
                    "front": "What is the key difference between memoization and tabulation?",
                    "back": "Memoization is top-down recursion with caching; tabulation is bottom-up iterative filling of a DP table.",
                    "hint": "Stack frames vs loops.",
                    "ease": 2.6,
                    "interval": 4,
                    "repetitions": 2,
                    "due_date": today.isoformat(),
                    "last_quality": 4,
                    "last_reviewed": _iso_days_ago(2, 11),
                },
                {
                    "id": _new_id("card"),
                    "front": "What is the time complexity of the classic 0/1 Knapsack DP algorithm?",
                    "back": "O(n * W), where n is the number of items and W is the knapsack capacity (pseudo-polynomial).",
                    "hint": "Rows x Columns.",
                    "ease": 2.5,
                    "interval": 2,
                    "repetitions": 1,
                    "due_date": today.isoformat(),
                    "last_quality": 3,
                    "last_reviewed": _iso_days_ago(1, 15),
                },
            ],
        },
        {
            "id": deck_econ_id,
            "user_id": user_id,
            "title": "Microeconomics: Elasticity & Surplus",
            "subject": "Microeconomics",
            "topic": "Price Elasticity",
            "material_id": mat_econ_id,
            "description": "Demand elasticity rules, total revenue test, and tax burden intuition.",
            "created_at": _iso_days_ago(2, 17),
            "cards": [
                {
                    "id": _new_id("card"),
                    "front": "If demand is price elastic (|Ed| > 1), what happens to total revenue when price increases?",
                    "back": "Total revenue decreases because quantity demanded falls proportionally more than the price rises.",
                    "hint": "TR = P x Q.",
                    "ease": 2.6,
                    "interval": 3,
                    "repetitions": 2,
                    "due_date": (today + timedelta(days=2)).isoformat(),
                    "last_quality": 4,
                    "last_reviewed": _iso_days_ago(1, 17),
                },
                {
                    "id": _new_id("card"),
                    "front": "Who bears more of a per-unit excise tax between buyers and sellers?",
                    "back": "The more inelastic side of the market bears the larger share of the tax burden.",
                    "hint": "Harder to walk away from the market.",
                    "ease": 2.4,
                    "interval": 1,
                    "repetitions": 1,
                    "due_date": today.isoformat(),
                    "last_quality": 3,
                    "last_reviewed": _iso_days_ago(1, 18),
                },
                {
                    "id": _new_id("card"),
                    "front": "Why does demand become more elastic over a longer time horizon?",
                    "back": "Consumers have more time to discover substitutes and adjust consumption habits.",
                    "hint": "Example: gasoline prices.",
                    "ease": 2.5,
                    "interval": 5,
                    "repetitions": 2,
                    "due_date": (today + timedelta(days=4)).isoformat(),
                    "last_quality": 4,
                    "last_reviewed": _iso_days_ago(2, 9),
                },
            ],
        },
    ]

    quiz_bio_id = _new_id("quiz")
    quiz_cs_id = _new_id("quiz")

    quizzes = [
        {
            "id": quiz_bio_id,
            "user_id": user_id,
            "title": "Oxidative Phosphorylation Checkpoint",
            "subject": "Biology",
            "topic": "Oxidative Phosphorylation",
            "difficulty": "medium",
            "material_id": mat_bio_id,
            "created_at": _iso_days_ago(4, 13),
            "questions": [
                {
                    "id": "q1",
                    "question": "Which complex accepts electrons directly from FADH2?",
                    "options": ["Complex I", "Complex II", "Complex III", "Complex IV"],
                    "answer_index": 1,
                    "explanation": "FADH2 enters the electron transport chain at Complex II (succinate dehydrogenase), bypassing Complex I."
                },
                {
                    "id": "q2",
                    "question": "Where are protons (H+) pumped to establish the proton-motive force?",
                    "options": ["Cytosol", "Mitochondrial matrix", "Intermembrane space", "Endoplasmic reticulum"],
                    "answer_index": 2,
                    "explanation": "Complexes I, III, and IV pump H+ from the matrix into the intermembrane space."
                },
                {
                    "id": "q3",
                    "question": "Cyanide primarily inhibits which component of cellular respiration?",
                    "options": ["ATP synthase", "Complex I", "Complex IV", "Hexokinase"],
                    "answer_index": 2,
                    "explanation": "Cyanide binds cytochrome c oxidase (Complex IV), preventing electron transfer to oxygen."
                },
                {
                    "id": "q4",
                    "question": "What drives ATP synthesis as protons flow through ATP synthase?",
                    "options": ["Direct oxidation of glucose", "Electrochemical proton gradient", "Release of CO2", "Hydrolysis of NADH"],
                    "answer_index": 1,
                    "explanation": "Chemiosmosis couples the downhill flow of H+ ions down the electrochemical gradient to ADP phosphorylation."
                }
            ]
        },
        {
            "id": quiz_cs_id,
            "user_id": user_id,
            "title": "Dynamic Programming Practice",
            "subject": "Computer Science",
            "topic": "Dynamic Programming",
            "difficulty": "medium",
            "material_id": mat_cs_id,
            "created_at": _iso_days_ago(2, 10),
            "questions": [
                {
                    "id": "q1",
                    "question": "Which approach avoids recursion call-stack overhead?",
                    "options": ["Top-down memoization", "Bottom-up tabulation", "Naive recursion", "Backtracking"],
                    "answer_index": 1,
                    "explanation": "Tabulation iteratively fills a table from base cases using loops, avoiding recursion depth limits."
                },
                {
                    "id": "q2",
                    "question": "What defines overlapping subproblems?",
                    "options": ["Subproblems are solved in parallel", "The same subproblems are recomputed multiple times", "Subproblems share the same array index", "Solutions only depend on greedy choices"],
                    "answer_index": 1,
                    "explanation": "DP improves efficiency specifically by caching subproblems that recur repeatedly."
                },
                {
                    "id": "q3",
                    "question": "When can a 2D DP table often be compressed into a 1D rolling array?",
                    "options": ["Never", "When transitions only read from the current and previous row", "Only for graph problems", "When memoization is disabled"],
                    "answer_index": 1,
                    "explanation": "If row i only depends on row i-1, earlier rows can be discarded safely."
                }
            ]
        },
    ]

    quiz_attempts = [
        {
            "id": _new_id("att"),
            "user_id": user_id,
            "quiz_id": quiz_bio_id,
            "quiz_title": "Oxidative Phosphorylation Checkpoint",
            "subject": "Biology",
            "topic": "Oxidative Phosphorylation",
            "score": 2,
            "total": 4,
            "accuracy": 50.0,
            "answers": [1, 1, 2, 0],
            "completed_at": _iso_days_ago(4, 15),
        },
        {
            "id": _new_id("att"),
            "user_id": user_id,
            "quiz_id": quiz_cs_id,
            "quiz_title": "Dynamic Programming Practice",
            "subject": "Computer Science",
            "topic": "Dynamic Programming",
            "score": 3,
            "total": 3,
            "accuracy": 100.0,
            "answers": [1, 1, 1],
            "completed_at": _iso_days_ago(2, 13),
        },
        {
            "id": _new_id("att"),
            "user_id": user_id,
            "quiz_id": _new_id("quiz"),
            "quiz_title": "Elasticity Quick Check",
            "subject": "Microeconomics",
            "topic": "Price Elasticity",
            "score": 3,
            "total": 4,
            "accuracy": 75.0,
            "answers": [0, 1, 2, 1],
            "completed_at": _iso_days_ago(1, 16),
        },
        {
            "id": _new_id("att"),
            "user_id": user_id,
            "quiz_id": _new_id("quiz"),
            "quiz_title": "Graph Traversal Warmup",
            "subject": "Computer Science",
            "topic": "Graph Algorithms",
            "score": 2,
            "total": 4,
            "accuracy": 50.0,
            "answers": [0, 2, 1, 3],
            "completed_at": _iso_days_ago(0, 8),
        },
    ]

    sessions = [
        {
            "id": _new_id("ses"),
            "user_id": user_id,
            "title": "Review Oxidative Phosphorylation Deck",
            "subject": "Biology",
            "topic": "Oxidative Phosphorylation",
            "date": _date_offset(0),
            "time": "18:00",
            "duration_min": 35,
            "session_type": "Flashcards",
            "priority": "high",
            "completed": False,
        },
        {
            "id": _new_id("ses"),
            "user_id": user_id,
            "title": "Graph Algorithms BFS/DFS Practice",
            "subject": "Computer Science",
            "topic": "Graph Algorithms",
            "date": _date_offset(0),
            "time": "20:00",
            "duration_min": 45,
            "session_type": "Quiz Drill",
            "priority": "high",
            "completed": False,
        },
        {
            "id": _new_id("ses"),
            "user_id": user_id,
            "title": "Dynamic Programming Timed Set",
            "subject": "Computer Science",
            "topic": "Dynamic Programming",
            "date": _date_offset(1),
            "time": "10:00",
            "duration_min": 50,
            "session_type": "Deep Work",
            "priority": "medium",
            "completed": False,
        },
        {
            "id": _new_id("ses"),
            "user_id": user_id,
            "title": "Elasticity & Tax Incidence Notes",
            "subject": "Microeconomics",
            "topic": "Price Elasticity",
            "date": _date_offset(2),
            "time": "15:30",
            "duration_min": 30,
            "session_type": "Summary Review",
            "priority": "low",
            "completed": True,
        },
    ]

    study_logs = [
        {"user_id": user_id, "date": _date_offset(-6), "minutes": 35},
        {"user_id": user_id, "date": _date_offset(-5), "minutes": 50},
        {"user_id": user_id, "date": _date_offset(-4), "minutes": 40},
        {"user_id": user_id, "date": _date_offset(-3), "minutes": 25},
        {"user_id": user_id, "date": _date_offset(-2), "minutes": 65},
        {"user_id": user_id, "date": _date_offset(-1), "minutes": 45},
        {"user_id": user_id, "date": _date_offset(0), "minutes": 30},
    ]

    return {
        "materials": materials,
        "decks": decks,
        "quizzes": quizzes,
        "quiz_attempts": quiz_attempts,
        "sessions": sessions,
        "study_logs": study_logs,
    }
