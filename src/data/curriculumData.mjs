export const CURRICULUM_MODULES = [
  {
    slug: 'python-programming',
    category: 'Python',
    title: 'Python Programming: Core Syntax to Object-Oriented Design',
    seoTitle: 'Python Programming Guide: Syntax to OOP – Short Study',
    shortSummary:
      'Master Python from variables, operators, and control flow through functions, collections, OOP, file handling, and safe exception management.',
    learningObjectives: [
      'Understand dynamic variable binding and Python built-in scalar and collection types.',
      'Write clean conditional logic, deterministic loops, and reusable typed functions.',
      'Model domain entities using classes, constructors, and encapsulation.',
      'Safely read/write files using context managers and handle runtime errors explicitly.'
    ],
    topics: [
      {
        title: 'Introduction to Python, Variables & Data Types',
        explanation:
          'Python is a readable, interpreted general-purpose language. Variables act as name references bound to objects in memory. Core primitive types include int (arbitrary precision), float, bool, and immutable str.',
        syntaxLabel: 'Python 3',
        code: `course_title = "Computer Science 101"
enrolled_students = 42
completion_rate = 0.875
is_active = True

print(f"{course_title} | {enrolled_students} learners | {completion_rate:.1%}")`,
        expectedOutput: `Computer Science 101 | 42 learners | 87.5%`,
        lineByLine: [
          'Lines 1–4 bind variable names to string, integer, float, and boolean objects without manual type keywords.',
          'Line 6 evaluates an f-string: {completion_rate:.1%} multiplies 0.875 by 100 and formats it to 1 decimal place with a % suffix.',
          'print(...) writes the formatted text line to standard output.'
        ],
        realWorldUseCase:
          'Automation scripts, backend web services, data processing pipelines, and rapid algorithm prototyping.',
        commonMistake:
          'Assuming "10" + 5 coerces automatically like JavaScript; Python raises a TypeError unless you explicitly cast with int("10").',
        exercise: {
          prompt:
            'Given raw_score = "84" and bonus = 6, write a one-line expression that computes the integer sum 90.',
          hint: 'Convert the string to an integer using int(...) before adding.',
          answer: 'int(raw_score) + bonus'
        }
      },
      {
        title: 'Operators, Conditionals & Loops',
        explanation:
          'Python uses indentation (4 spaces) to define block scope. Use if/elif/else for branching, for loops to iterate sequences or ranges, and while loops when iteration depends on state.',
        syntaxLabel: 'Python 3',
        code: `def grade_score(score: int) -> str:
    if score >= 90:
        return "A"
    elif score >= 75:
        return "B"
    elif score >= 60:
        return "C"
    return "Needs Review"

for attempt, mark in enumerate([68, 82, 94], start=1):
    print(f"Attempt {attempt}: {grade_score(mark)}")`,
        expectedOutput: `Attempt 1: C
Attempt 2: B
Attempt 3: A`,
        lineByLine: [
          'Lines 1–8 define grade_score taking an int and returning a grade string; branches evaluate top-down and return immediately on the first match.',
          'Line 10 pairs each list element with a 1-based counter using enumerate(..., start=1).',
          'Line 11 invokes grade_score(mark) inside the f-string and prints one line per attempt.'
        ],
        realWorldUseCase:
          'Validating input thresholds, batch-processing student records, and paginating API responses.',
        commonMistake:
          'Using float division / when integer floor division // is required, or mutating a list while iterating directly over it.',
        exercise: {
          prompt:
            'What output is printed if grade_score(75) is called? Which operator checks integer floor division in Python?',
          hint: '75 satisfies score >= 75 on line 4; floor division uses a doubled slash.',
          answer:
            'grade_score(75) returns "B". Integer floor division uses the // operator (e.g., 7 // 2 == 3).'
        }
      },
      {
        title: 'Functions, Lists, Tuples, Dictionaries & Sets',
        explanation:
          'Lists are mutable ordered sequences; tuples are immutable fixed records; sets store unique hashable items with O(1) average lookup; dictionaries map keys to values.',
        syntaxLabel: 'Python 3',
        code: `def summarize_topics(topics: list[str], scores: dict[str, int]) -> tuple[int, float]:
    unique_topics = set(topics)
    total = sum(scores.get(t, 0) for t in unique_topics)
    avg = total / len(unique_topics) if unique_topics else 0.0
    return len(unique_topics), avg

print(summarize_topics(["loops", "loops", "dicts"], {"loops": 90, "dicts": 80}))`,
        expectedOutput: `(2, 85.0)`,
        lineByLine: [
          'Line 2 converts the list into a set, eliminating the duplicate "loops" entry.',
          'Line 3 looks up each unique topic safely via scores.get(t, 0) so missing keys default to 0 instead of raising KeyError.',
          'Line 4 guards against ZeroDivisionError if unique_topics is empty.',
          'Line 5 returns a 2-tuple containing the unique topic count (2) and mean score (85.0).'
        ],
        realWorldUseCase:
          'Indexing configuration maps, deduplicating log entries, and returning structured multi-value function results.',
        commonMistake:
          'Passing a mutable default argument like def add_item(items=[]): instead of items: list[str] | None = None.',
        exercise: {
          prompt:
            'Why does scores.get("trees", 0) prevent a runtime crash compared to scores["trees"] when "trees" is absent?',
          hint: 'Compare dict lookup methods when a key is not stored in the hash table.',
          answer:
            'scores["trees"] raises KeyError when the key is missing, whereas scores.get("trees", 0) returns the fallback value 0.'
        }
      },
      {
        title: 'Object-Oriented Programming, File Handling & Exceptions',
        explanation:
          'Classes combine data attributes and methods. Always open files using context managers (with open(...) or pathlib.Path helpers) so file descriptors release deterministically, and catch specific exceptions instead of bare except.',
        syntaxLabel: 'Python 3',
        code: `from pathlib import Path

class StudyRecord:
    def __init__(self, topic: str, minutes: int) -> None:
        self.topic = topic
        self.minutes = minutes

def load_syllabus(file_path: str) -> str:
    try:
        return Path(file_path).read_text(encoding="utf-8")
    except FileNotFoundError:
        return "Syllabus file is not available yet."

record = StudyRecord("Exceptions", 35)
print(record.topic, record.minutes, "|", load_syllabus("missing.txt"))`,
        expectedOutput: `Exceptions 35 | Syllabus file is not available yet.`,
        lineByLine: [
          'Lines 3–6 define StudyRecord with an __init__ constructor storing topic and minutes on the instance (self).',
          'Lines 8–12 try reading UTF-8 text from file_path; pathlib handles closing the underlying file descriptor automatically.',
          'Line 11 handles only FileNotFoundError so unexpected permission or encoding errors are never silently swallowed.'
        ],
        realWorldUseCase:
          'Building maintainable CLI utilities, parsing CSV/JSON datasets, and encapsulating business entities.',
        commonMistake:
          'Using bare except: blocks which swallow KeyboardInterrupt and hide genuine logic bugs.',
        exercise: {
          prompt:
            'Modify load_syllabus conceptually: what happens if the file exists and contains "Python Basics"?',
          hint: 'Path(file_path).read_text(...) returns the file content before the except block runs.',
          answer:
            'No exception is raised, so load_syllabus returns the string "Python Basics" directly.'
        }
      }
    ],
    faqs: [
      {
        q: 'Is Python a good first programming language for school and college students?',
        a: 'Yes. Python minimizes syntactic boilerplate so beginners can focus on variables, control flow, functions, and problem decomposition right away.'
      },
      {
        q: 'When should I choose a tuple instead of a list in Python?',
        a: 'Use a tuple for fixed-structure records that should not change after creation (such as coordinates or database rows) and a list for homogeneous collections that grow or shrink.'
      }
    ],
    references: [
      {
        label: 'Official Python 3 Tutorial',
        url: 'https://docs.python.org/3/tutorial/index.html'
      },
      {
        label: 'Python Built-in Data Structures',
        url: 'https://docs.python.org/3/tutorial/datastructures.html'
      }
    ]
  },
  {
    slug: 'c-programming',
    category: 'C Programming',
    title: 'C Programming: Memory Model, Pointers & Structures',
    seoTitle: 'C Programming Guide: Pointers & Structs – Short Study',
    shortSummary:
      'Build rock-solid systems foundations in C: compilation, scalar types, arrays, functions, pointer arithmetic, and struct memory layout.',
    learningObjectives: [
      'Trace the four stages of C compilation from preprocessor to executable binary.',
      'Pass arrays safely to functions by pairing pointers with explicit element counts.',
      'Understand stack vs. heap memory, pointer dereferencing, and malloc/free discipline.',
      'Model structured records cleanly with typedef struct and const pointers.'
    ],
    topics: [
      {
        title: 'Introduction to C, Data Types & Operators',
        explanation:
          'C gives programmers direct control over memory and CPU instructions. Fundamental types include int, char, float, double, and size_t for array sizes and byte counts.',
        syntaxLabel: 'C11',
        code: `#include <stdio.h>

int main(void) {
    int modules = 9;
    double progress = 75.5;
    printf("Completed %d modules (%.1f%%)\\n", modules, progress);
    return 0;
}`,
        expectedOutput: `Completed 9 modules (75.5%)`,
        lineByLine: [
          'Line 1 includes <stdio.h> so the compiler knows the signature of printf.',
          'Line 3 marks the entry point returning an exit status int to the operating system.',
          'Lines 4–5 declare stack-allocated int and double variables with explicit initial values.',
          'Line 6 formats %d (signed decimal int), %.1f (double with 1 decimal place), and %% (a literal percent sign).'
        ],
        realWorldUseCase:
          'Operating system kernels, embedded microcontrollers, compilers, and high-throughput database engines.',
        commonMistake:
          'Reading uninitialized local variables on the stack, which contain indeterminate garbage values.',
        exercise: {
          prompt:
            'Why do we write %% instead of a single % inside printf("... (%.1f%%)\\n", ...)?',
          hint: 'printf treats % as the start of a format specifier.',
          answer:
            'A single % begins a format specifier like %d or %f; doubling it as %% instructs printf to output a literal percent character.'
        }
      },
      {
        title: 'Conditionals, Loops, Arrays & Functions',
        explanation:
          'Arrays store elements contiguously in memory. Because C decays arrays into pointers when passed to functions, always pass the array length as a separate size_t parameter.',
        syntaxLabel: 'C11',
        code: `#include <stddef.h>
#include <stdio.h>

int find_max(const int *arr, size_t len) {
    int max_val = arr[0];
    for (size_t i = 1; i < len; i++) {
        if (arr[i] > max_val) {
            max_val = arr[i];
        }
    }
    return max_val;
}

int main(void) {
    int nums[] = {14, 42, 27, 9};
    printf("Max: %d\\n", find_max(nums, 4));
    return 0;
}`,
        expectedOutput: `Max: 42`,
        lineByLine: [
          'Line 4 marks arr as const int * so find_max cannot accidentally modify the caller’s array.',
          'Line 5 initializes max_val to the first element (assuming len >= 1).',
          'Lines 6–10 iterate indices 1 through len - 1 sequentially, updating max_val whenever a larger integer is seen.',
          'Line 16 passes both the array (which decays to &nums[0]) and its element count 4.'
        ],
        realWorldUseCase:
          'Signal processing buffers, sensor telemetry arrays, and low-overhead numeric loops.',
        commonMistake:
          'Writing past index len - 1 (buffer overflow), causing undefined behavior or memory corruption.',
        exercise: {
          prompt:
            'What expression computes the element count of a local array int nums[] = {14, 42, 27, 9}; inside the same scope without hardcoding 4?',
          hint: 'Divide the total byte size of the array by the byte size of one element.',
          answer: 'sizeof(nums) / sizeof(nums[0])'
        }
      },
      {
        title: 'Pointers & Structures',
        explanation:
          'A pointer variable stores a memory address (& obtains an address; * dereferences it). Structures combine related fields under one type name and use -> when accessed through a pointer.',
        syntaxLabel: 'C11',
        code: `#include <stdio.h>

typedef struct {
    int id;
    char section;
} Learner;

void print_learner(const Learner *l) {
    if (!l) return;
    printf("Learner #%d (Section %c)\\n", l->id, l->section);
}

int main(void) {
    Learner student = {104, 'B'};
    print_learner(&student);
    return 0;
}`,
        expectedOutput: `Learner #104 (Section B)`,
        lineByLine: [
          'Lines 3–6 define a composite struct aliased as Learner via typedef.',
          'Line 9 performs a defensive NULL check before dereferencing l.',
          'Line 10 uses the arrow operator l->id, equivalent to (*l).id.',
          'Line 15 passes the address &student so no full struct copy is needed.'
        ],
        realWorldUseCase:
          'Implementing linked lists, device driver descriptors, and network packet headers.',
        commonMistake:
          'Returning a pointer to a local stack variable after the function returns (dangling pointer).',
        exercise: {
          prompt:
            'How would you access the id field if l were passed by value (Learner l) instead of a pointer?',
          hint: 'Direct struct values use dot syntax instead of the arrow operator.',
          answer: 'l.id'
        }
      }
    ],
    faqs: [
      {
        q: 'Why do computer science programs still teach C first?',
        a: 'C reveals how variables, arrays, strings, call stacks, and heap allocation actually work in hardware memory—knowledge that transfers to every higher-level language.'
      },
      {
        q: 'What compiler flags should beginners enable when compiling C?',
        a: 'Compile with gcc -Wall -Wextra -std=c11 so the compiler warns about uninitialized variables, signed/unsigned mismatches, and missing return values.'
      }
    ],
    references: [
      {
        label: 'cppreference C Language Reference',
        url: 'https://en.cppreference.com/w/c'
      },
      {
        label: 'cppreference C Standard Input/Output (<stdio.h>)',
        url: 'https://en.cppreference.com/w/c/io'
      }
    ]
  },
  {
    slug: 'cpp-object-oriented',
    category: 'C++',
    title: 'C++ Object-Oriented Programming & Polymorphism',
    seoTitle: 'C++ OOP Guide: Classes & Polymorphism – Short Study',
    shortSummary:
      'Learn C++ data types, references, classes, member initializer constructors, inheritance hierarchies, and runtime virtual polymorphism.',
    learningObjectives: [
      'Distinguish pass-by-value, pass-by-const-reference, and pointer semantics.',
      'Design encapsulated classes using member initializer lists and RAII principles.',
      'Build clean inheritance hierarchies with virtual destructors and override safety.'
    ],
    topics: [
      {
        title: 'Introduction to C++, Data Types & Functions',
        explanation:
          'C++ combines C-level hardware efficiency with strong type abstraction. Prefer std::string and std::vector over raw C arrays, and pass large objects by const reference (const T&) to avoid unnecessary copies.',
        syntaxLabel: 'C++17',
        code: `#include <iostream>
#include <string>

void announce(const std::string& topic, int level) {
    std::cout << topic << " [Level " << level << "]\\n";
}

int main() {
    announce("Pointers & References", 2);
    return 0;
}`,
        expectedOutput: `Pointers & References [Level 2]`,
        lineByLine: [
          'Lines 1–2 include standard C++ stream I/O and std::string.',
          'Line 4 receives topic as const std::string&—borrowing the string without copying characters or allowing mutation.',
          'Line 5 streams text cleanly to std::cout using operator<<.'
        ],
        realWorldUseCase:
          'Competitive programming, game engines, high-frequency trading systems, and desktop compilers.',
        commonMistake:
          'Passing large std::vector or std::string objects by value inside tight loops, causing repeated heap allocations.',
        exercise: {
          prompt: 'Why is const std::string& preferable to std::string when a function only reads text?',
          hint: 'Think about memory copying vs. read-only borrowing.',
          answer:
            'const std::string& avoids allocating and copying the string buffer while still preventing accidental edits inside the function.'
        }
      },
      {
        title: 'Classes, Objects & Constructors',
        explanation:
          'Constructors initialize member variables directly via member initializer lists before the constructor body executes. Keep internal fields private and expose const-qualified getters.',
        syntaxLabel: 'C++17',
        code: `#include <iostream>
#include <string>
#include <utility>

class NoteCard {
private:
    std::string title_;
    int minutes_;
public:
    NoteCard(std::string title, int minutes)
        : title_(std::move(title)), minutes_(minutes) {}

    const std::string& title() const { return title_; }
    int minutes() const { return minutes_; }
};

int main() {
    NoteCard card("C++ Classes", 25);
    std::cout << card.title() << " (" << card.minutes() << " min)\\n";
}`,
        expectedOutput: `C++ Classes (25 min)`,
        lineByLine: [
          'Lines 6–8 keep title_ and minutes_ private to enforce class invariants.',
          'Lines 10–11 use a member initializer list and std::move to construct title_ directly without a double copy.',
          'Lines 13–14 mark getters const so they can be called even on const NoteCard& references.'
        ],
        realWorldUseCase:
          'Designing safe resource wrappers (files, sockets, mutex locks) with deterministic cleanup.',
        commonMistake:
          'Omitting const on getter methods, preventing callers with const references from reading values.',
        exercise: {
          prompt:
            'What compiler error occurs if card is declared as const NoteCard card(...) and minutes() is missing the trailing const keyword?',
          hint: 'A non-const member method cannot be called on a const object.',
          answer:
            'The compiler rejects card.minutes() because calling a non-const method on a const object discards qualifiers.'
        }
      },
      {
        title: 'Inheritance & Polymorphism',
        explanation:
          'Runtime polymorphism uses base class pointers or references pointing to derived objects. Always mark base class destructors virtual and mark overridden methods with override.',
        syntaxLabel: 'C++17',
        code: `#include <iostream>
#include <memory>
#include <string>

class Resource {
public:
    virtual ~Resource() = default;
    virtual std::string kind() const = 0;
};

class PdfResource : public Resource {
public:
    std::string kind() const override { return "PDF Guide"; }
};

int main() {
    std::unique_ptr<Resource> item = std::make_unique<PdfResource>();
    std::cout << item->kind() << "\\n";
}`,
        expectedOutput: `PDF Guide`,
        lineByLine: [
          'Line 7 declares a virtual destructor so deleting via a base Resource* runs PdfResource::~PdfResource cleanly.',
          'Line 8 makes kind() pure virtual (= 0), turning Resource into an abstract interface.',
          'Line 13 uses override so the compiler verifies an exact signature match with the base class.',
          'Line 17 manages ownership safely via std::unique_ptr without manual delete.'
        ],
        realWorldUseCase:
          'Plugin architectures, UI widget trees, and simulation entity hierarchies.',
        commonMistake:
          'Forgetting virtual ~Resource() on a polymorphic base class, causing partial destruction when deleting via a base pointer.',
        exercise: {
          prompt: 'Can you instantiate Resource r; directly when kind() is declared as = 0?',
          hint: 'Check what = 0 means for an abstract base class.',
          answer:
            'No. A class with at least one pure virtual function is abstract and cannot be instantiated directly.'
        }
      }
    ],
    faqs: [
      {
        q: 'What is the difference between overloading and overriding in C++?',
        a: 'Function overloading defines multiple functions with the same name but different parameter lists in the same scope. Overriding replaces a base class virtual method in a derived class using the exact same signature.'
      }
    ],
    references: [
      {
        label: 'cppreference C++ Language & STL Documentation',
        url: 'https://en.cppreference.com/w/cpp'
      },
      {
        label: 'C++ Core Guidelines (ISOCPP)',
        url: 'https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines'
      }
    ]
  },
  {
    slug: 'web-development',
    category: 'Web Development',
    title: 'Web Development: Semantic HTML, CSS Layout & JavaScript DOM',
    seoTitle: 'Web Development Guide: HTML, CSS & JS DOM – Short Study',
    shortSummary:
      'Build accessible, responsive websites using semantic HTML5, modern CSS Flexbox/Grid, ES6+ JavaScript, and safe DOM manipulation.',
    learningObjectives: [
      'Structure web documents semantically for screen readers and search engine crawlers.',
      'Compose fluid, mobile-first layouts using the CSS box model, Flexbox, and Grid.',
      'Handle browser events cleanly and update the DOM without introducing XSS risks.'
    ],
    topics: [
      {
        title: 'HTML Fundamentals & Accessibility',
        explanation:
          'HTML defines document meaning. Pair landmark elements (<header>, <nav>, <main>, <article>, <footer>) with one clear <h1> per page and explicit form labels.',
        syntaxLabel: 'HTML5',
        code: `<main>
  <article aria-labelledby="note-heading">
    <h1 id="note-heading">Semantic HTML Foundations</h1>
    <p>Meaningful tags improve keyboard navigation and SEO indexing.</p>
  </article>
</main>`,
        expectedOutput: `Renders a primary <main> landmark containing a titled <article> with a level-1 heading ("Semantic HTML Foundations") and supporting paragraph.`,
        lineByLine: [
          'Line 1 <main> marks the dominant content region so screen-reader "skip to main content" links work properly.',
          'Line 2 <article aria-labelledby="note-heading"> links the article region to its heading ID.',
          'Lines 3–4 define the primary page <h1> and concise body copy.'
        ],
        realWorldUseCase:
          'Accessible web applications, documentation portals, and search-engine-optimized publishing.',
        commonMistake:
          'Using clickable <div> elements instead of native <button> or <a> tags, breaking keyboard focus and screen readers.',
        exercise: {
          prompt:
            'Which HTML element should trigger an in-page filter action, and which should navigate to another URL?',
          hint: 'Distinguish between triggering actions and navigating to routes/URLs.',
          answer:
            'Use <button type="button"> for in-page actions (like toggling filters) and <a href="..."> for navigating to URLs.'
        }
      },
      {
        title: 'CSS Fundamentals & Responsive Web Design',
        explanation:
          'Set box-sizing: border-box so element widths include padding and borders. Combine Flexbox for navbars/toolbars with CSS Grid for multi-column cards and clamp() for fluid typography.',
        syntaxLabel: 'CSS3',
        code: `.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
  gap: 1.5rem;
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}`,
        expectedOutput: `Responsive multi-column grid: 1 column on narrow phones (< 36rem), automatically expanding to 2–3+ equal-width tracks on wider screens with 1.5rem spacing.`,
        lineByLine: [
          'Line 2 activates CSS Grid layout on the container.',
          'Line 3 tells the browser to pack as many columns >= 18rem wide as fit in the viewport, splitting remaining width equally (1fr).',
          'Lines 7–9 honor users who disable motion at the OS accessibility level.'
        ],
        realWorldUseCase:
          'Building layouts that adapt seamlessly across smartphones, tablets, laptops, and 4K displays.',
        commonMistake:
          'Hardcoding fixed pixel widths (width: 1200px) on containers, causing horizontal scrollbars on mobile.',
        exercise: {
          prompt:
            'What happens on a 320px-wide phone if minmax(18rem, 1fr) is used inside a container with zero padding when 1rem = 16px?',
          hint: '18rem equals 288px—compare 288px against 320px.',
          answer:
            'Because 288px fits inside 320px, CSS Grid creates 1 column cleanly; on even narrower containers, wrapping with min(18rem, 100%) prevents any horizontal overflow.'
        }
      },
      {
        title: 'JavaScript Fundamentals & Safe DOM Manipulation',
        explanation:
          'Use const and let, attach listeners via addEventListener, and always sanitize or render user-provided strings via textContent instead of innerHTML.',
        syntaxLabel: 'JavaScript ES2022',
        code: `const searchInput = document.querySelector("#note-search");
const countLabel = document.querySelector("#result-count");

if (searchInput && countLabel) {
  searchInput.addEventListener("input", (event) => {
    const query = event.target.value.trim();
    countLabel.textContent = query ? \`Filtering: \${query}\` : "Showing all notes";
  });
}`,
        expectedOutput: `Typing "python" into #note-search updates #result-count safely to "Filtering: python"; clearing the input restores "Showing all notes".`,
        lineByLine: [
          'Lines 1–2 query DOM nodes once and store references in immutable const bindings.',
          'Line 4 guards against null if an element is absent from the current page.',
          'Lines 5–8 listen for real-time input events and assign plain text via textContent, preventing HTML script injection.'
        ],
        realWorldUseCase:
          'Client-side filtering, form validation, interactive calculators, and progressive enhancement.',
        commonMistake:
          'Injecting user input into element.innerHTML, creating Cross-Site Scripting (XSS) vulnerabilities.',
        exercise: {
          prompt:
            'If a user types "<img src=x onerror=alert(1)>" into #note-search above, does the script execute?',
          hint: 'Look at which DOM property receives the string on line 7.',
          answer:
            'No. Assigning to textContent treats angle brackets as literal characters rather than parsing HTML or executing inline event handlers.'
        }
      }
    ],
    faqs: [
      {
        q: 'When should I use CSS Flexbox vs. CSS Grid?',
        a: 'Use Flexbox for one-dimensional alignment (a row of buttons or navigation links) and CSS Grid for two-dimensional page structures with rows and columns.'
      }
    ],
    references: [
      {
        label: 'MDN HTML Reference',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTML'
      },
      {
        label: 'MDN CSS Grid Layout Guide',
        url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout'
      },
      {
        label: 'MDN JavaScript & DOM Guide',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model'
      }
    ]
  },
  {
    slug: 'computer-science-fundamentals',
    category: 'Computer Science Fundamentals',
    title: 'Computer Science Core: DSA, OS, Databases & Networks',
    seoTitle: 'CS Core Guide: DSA, OS, SQL & Networks – Short Study',
    shortSummary:
      'Connect software theory to production engineering across Data Structures, Algorithms, Operating Systems, Relational Databases, and TCP/IP.',
    learningObjectives: [
      'Analyze algorithm efficiency using Big-O time and space complexity.',
      'Understand process vs. thread concurrency, scheduling, and deadlock prevention.',
      'Apply relational database normalization (1NF–3NF) and write clear SQL queries.',
      'Trace how DNS, TCP handshakes, TLS, and HTTP status codes power the web.'
    ],
    topics: [
      {
        title: 'Data Structures & Algorithms',
        explanation:
          'Choosing the right data structure determines runtime scalability. Arrays offer O(1) random access; hash maps provide O(1) average lookup; balanced trees guarantee O(log n) ordered operations.',
        syntaxLabel: 'TypeScript',
        code: `function binarySearch(sorted: number[], target: number): number {
  let lo = 0;
  let hi = sorted.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (sorted[mid] === target) return mid;
    if (sorted[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

console.log(binarySearch([4, 11, 18, 29, 45], 29));`,
        expectedOutput: `3`,
        lineByLine: [
          'Lines 2–3 initialize inclusive search bounds lo and hi.',
          'Line 5 computes the midpoint safely without overflowing 32-bit integers in lower-level languages.',
          'Lines 6–8 return index mid on exact match or discard half of the remaining range on each step, achieving O(log n) time and O(1) extra space.'
        ],
        realWorldUseCase:
          'Database B-tree indexing, search autocomplete, route shortest-path calculation, and technical interviews.',
        commonMistake:
          'Applying binary search to an unsorted array or using while (lo < hi) with hi = mid - 1, which skips the single-element case.',
        exercise: {
          prompt:
            'At most how many comparisons does binary search perform to find or rule out a target in a sorted list of 1,024 elements?',
          hint: 'Compute log2(1024) plus 1 boundary comparison.',
          answer: 'At most 11 comparisons (since 2^10 = 1024, halving 1024 takes ~10–11 steps).'
        }
      },
      {
        title: 'Operating Systems & Database Fundamentals',
        explanation:
          'Operating systems isolate processes with virtual memory while threads share address space inside a process. Relational databases organize normalized tables connected by primary and foreign keys under ACID guarantees.',
        syntaxLabel: 'SQL',
        code: `SELECT language, COUNT(*) AS published_count
FROM coding_notes
WHERE is_published = TRUE
GROUP BY language
ORDER BY published_count DESC;`,
        expectedOutput: `Returns one row per programming language with at least one published note, sorted from highest note count to lowest.`,
        lineByLine: [
          'Line 3 filters only rows where is_published = TRUE before grouping.',
          'Line 4 partitions matching rows into buckets by language.',
          'Line 1 counts rows per bucket and aliases the column as published_count.',
          'Line 5 sorts buckets descending by count.'
        ],
        realWorldUseCase:
          'Designing concurrent backend servers, preventing race conditions, and structuring consistent application schemas.',
        commonMistake:
          'Storing comma-separated values in a single column (violating 1NF) instead of using a normalized join table.',
        exercise: {
          prompt:
            'In SQL, should filtering on grouped counts (e.g., published_count >= 5) use WHERE or HAVING?',
          hint: 'WHERE runs before GROUP BY; another clause filters aggregated groups.',
          answer:
            'Use HAVING published_count >= 5 (or HAVING COUNT(*) >= 5), because WHERE executes before aggregation.'
        }
      },
      {
        title: 'Computer Networks & Software Development Fundamentals',
        explanation:
          'A browser request resolves a hostname via DNS, opens a reliable TCP connection, negotiates TLS encryption, and exchanges structured HTTP requests and responses (2xx success, 4xx client error, 5xx server error).',
        syntaxLabel: 'HTTP',
        code: `GET /coding-notes HTTP/1.1
Host: fartiyal821.github.io
Accept: text/html,application/xhtml+xml`,
        expectedOutput: `HTTP/1.1 200 OK with Content-Type: text/html; charset=utf-8 when served cleanly.`,
        lineByLine: [
          'Line 1 specifies the safe idempotent GET method, target path /coding-notes, and protocol version.',
          'Line 2 sends the Host header required in HTTP/1.1 so shared edge servers route to the right domain.',
          'Line 3 informs the server that the client expects an HTML document response.'
        ],
        realWorldUseCase:
          'Debugging API latency, configuring caching headers, and securing client-server communication.',
        commonMistake:
          'Confusing authentication (401 Unauthorized) with missing permissions (403 Forbidden) in REST APIs.',
        exercise: {
          prompt:
            'Which HTTP status code should an API return if a client sends invalid JSON syntax in a POST body: 400 or 500?',
          hint: 'Determine whether the mistake came from the client request or a server crash.',
          answer:
            'Return 400 Bad Request (client error), reserving 5xx codes for unexpected server failures.'
        }
      }
    ],
    faqs: [
      {
        q: 'Why is Big-O notation independent of CPU clock speed?',
        a: 'Big-O measures how operation counts scale relative to input size n rather than wall-clock milliseconds on a specific machine, making algorithmic comparisons portable.'
      }
    ],
    references: [
      {
        label: 'MDN HTTP Overview',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview'
      },
      {
        label: 'PostgreSQL SQL Tutorial',
        url: 'https://www.postgresql.org/docs/current/tutorial.html'
      }
    ]
  },
  {
    slug: 'ai-powered-web-development',
    category: 'Web Development',
    title: 'AI-Powered Web Development & Computer Programming: Architectures & Active Practice',
    seoTitle: 'AI-Powered Web Development & Programming Guide – Short Study',
    shortSummary:
      'Learn how to design modern World Wide Web architectures, integrate Artificial Intelligence APIs into computer programming projects, and apply proven active practice methodologies for software engineering mastery.',
    learningObjectives: [
      'Understand World Wide Web protocols, client-server topology, and robust RESTful API design principles.',
      'Integrate Artificial Intelligence and LLM interaction pipelines safely into full-stack web applications.',
      'Apply computer programming best practices including strict typing, error handling, and modular architecture.',
      'Employ active practice learning methods to retain programming concepts and accelerate skill development.'
    ],
    topics: [
      {
        title: 'World Wide Web Architecture & HTTP Communication',
        explanation:
          'The World Wide Web relies on client-server architecture. Browsers send HTTP requests (GET, POST, PUT, DELETE) containing headers and payloads to web servers, which process logic, query databases, and return structured responses (HTML, JSON).',
        syntaxLabel: 'Python 3',
        code: `import json
from http.server import HTTPServer, BaseHTTPRequestHandler

class WebStudyHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/api/status":
            payload = {"status": "healthy", "service": "Short Study Web API"}
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(payload).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()
            self.wfile.write(b"Not Found")`,
        expectedOutput: `GET /api/status returns HTTP 200 OK with application/json payload {"status": "healthy", "service": "Short Study Web API"}.`,
        lineByLine: [
          'Line 4 defines a custom request handler inheriting from BaseHTTPRequestHandler.',
          'Line 5 overrides do_GET to inspect incoming HTTP GET request paths.',
          'Lines 7–11 construct a 200 OK HTTP response with correct Content-Type headers and serialized JSON body.'
        ],
        realWorldUseCase:
          'Building lightweight backend microservices, webhook receivers, and custom study API endpoints.',
        commonMistake:
          'Forgetting to call self.end_headers() before writing response bytes to self.wfile, resulting in malformed HTTP framing.',
        exercise: {
          prompt:
            'What HTTP status code should be returned if a client requests an unknown path such as /api/missing?',
          hint: 'Standard HTTP response code for missing resources is 404.',
          answer: 'HTTP 404 Not Found.'
        }
      },
      {
        title: 'Integrating Artificial Intelligence APIs into Web Applications',
        explanation:
          'Modern web applications integrate Artificial Intelligence models via secure server-side proxy routes. By encapsulating API credentials on the server, frontend clients communicate securely without exposing private keys.',
        syntaxLabel: 'JavaScript / Node.js',
        code: "async function generateStudySummary(promptText) {\n    if (!promptText || promptText.trim().length < 5) {\n        throw new Error(\"Prompt must be at least 5 characters.\");\n    }\n    const sanitizedQuery = promptText.trim().slice(0, 500);\n    return {\n        query: sanitizedQuery,\n        summary: \"AI-generated breakdown for: \" + sanitizedQuery,\n        timestamp: new Date().toISOString()\n    };\n}\n\ngenerateStudySummary(\"Explain recursion in Python\").then(console.log);",
        expectedOutput: `{ query: 'Explain recursion in Python', summary: 'AI-generated breakdown for: Explain recursion in Python', timestamp: '...' }`,
        lineByLine: [
          'Lines 2–4 validate input parameters defensively before processing.',
          'Line 6 sanitizes and truncates input to prevent prompt injection or payload bloating.',
          'Lines 7–12 return a structured JSON response object with timestamp.'
        ],
        realWorldUseCase:
          'Automated code explanation assistants, smart study recommendation engines, and dynamic quiz generators.',
        commonMistake:
          'Exposing private AI API keys directly in client-side browser JavaScript instead of routing through a secure backend API.',
        exercise: {
          prompt:
            'Why is server-side proxying required when communicating with external AI provider APIs in web applications?',
          hint: 'Think about credential security and CORS restrictions.',
          answer:
            'Server-side proxying keeps private API keys secure away from public browser inspection and avoids CORS blocking.'
        }
      },
      {
        title: 'Computer Programming Design Patterns & Clean Code',
        explanation:
          'Clean code principles emphasize readability, single responsibility, meaningful naming, and predictable error handling. Design patterns like Repository and Strategy help decouple business logic from storage mechanisms.',
        syntaxLabel: 'Python 3',
        code: `class CodingNoteRepository:
    def __init__(self, storage: list) -> None:
        self._storage = storage

    def find_published(self) -> list:
        return [note for note in self._storage if note.get("is_published")]

repo = CodingNoteRepository([
    {"title": "Python Basics", "is_published": True},
    {"title": "Draft Notes", "is_published": False}
])
print(len(repo.find_published()))`,
        expectedOutput: `1`,
        lineByLine: [
          'Lines 2–3 initialize the repository with an in-memory storage list.',
          'Lines 5–6 implement find_published using a list comprehension filtering active notes.',
          'Lines 8–12 instantiate the repository and print the count of published items (1).'
        ],
        realWorldUseCase:
          'Separating database querying logic from UI controllers in web frameworks.',
        commonMistake:
          'Placing direct database queries inside UI view components, making code difficult to unit test.',
        exercise: {
          prompt:
            'What design principle is illustrated by separating data access into a dedicated repository class?',
          hint: 'Separation of concerns or Single Responsibility Principle.',
          answer:
            'Separation of concerns / Single Responsibility Principle (SRP).'
        }
      },
      {
        title: 'Active Practice Methodologies for Software Engineering Mastery',
        explanation:
          'Passive reading yields low retention. Active practice—such as implementing algorithms from scratch, debugging broken code, explaining concepts in writing, and building complete projects—cements deep long-term mastery.',
        syntaxLabel: 'Python 3',
        code: `def active_recall_score(correct_answers: int, total_questions: int) -> float:
    if total_questions <= 0:
        return 0.0
    return round((correct_answers / total_questions) * 100, 2)

print(f"Recall Accuracy: {active_recall_score(8, 10)}%")`,
        expectedOutput: `Recall Accuracy: 80.0%`,
        lineByLine: [
          'Lines 2–3 guard against division by zero.',
          'Line 4 computes percentage accuracy and rounds to 2 decimal places.',
          'Line 6 prints the formatted recall accuracy score.'
        ],
        realWorldUseCase:
          'Flashcard study applications, self-assessment quizzes, and interview preparation trackers.',
        commonMistake:
          'Relying solely on watching video tutorials without writing code or solving coding exercises independently.',
        exercise: {
          prompt:
            'Why is active coding practice superior to passive video viewing for programming skill retention?',
          hint: 'Muscle memory, problem-solving, and error debugging.',
          answer:
            'Active practice builds practical problem-solving skills, muscle memory, and firsthand experience debugging runtime errors.'
        }
      }
    ],
    faqs: [
      {
        q: 'How does active practice improve programming retention?',
        a: 'Active practice forces your brain to retrieve syntax, structure logic, and debug errors independently, leading to permanent neural pathways rather than temporary recognition.'
      }
    ],
    references: [
      {
        label: 'MDN Web Docs - Getting Started with the Web',
        url: 'https://developer.mozilla.org/en-US/docs/Learn/Getting_started_with_the_web'
      },
      {
        label: 'Python Software Foundation Documentation',
        url: 'https://docs.python.org/3/'
      }
    ]
  }
];
