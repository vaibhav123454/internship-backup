const data = [
  {
    question: "What is the purpose of the collections.Counter class in Python?",
    correctAnswer:
      "The Counter class in the collections module is used to count the occurrences of elements in an iterable and create a dictionary-like object with element counts.",
    revealed: true,
    userAnswer:
      "the counter class in the collection of model is used to count the accurance of elements in a heteruble and create a dictionary like object and the element counts",
    similarityScore: 7.5,
    answered: true,
    timeTaken: 5.976121187210083,
  },
  {
    question: "What is a Python module?",
    correctAnswer:
      "A Python module is a file containing Python code that can be imported and used in other Python programs.",
    revealed: false,
    userAnswer:
      "what is a Python Mojo is a file containing python code that can be imported and used in other Python program",
    similarityScore: 8.1,
    skipped: false,
    answered: true,
    timeTaken: 6.667753458023071,
  },
  {
    question: "How do you reverse a string in Python?",
    correctAnswer:
      "You can use slicing ([::-1]) to create a reversed copy of a string in Python.",
    revealed: false,
    userAnswer:
      "how do you work Spring in Python you can use slicing to create a reverse copy of a string in Python",
    similarityScore: 7.1,
    skipped: false,
    answered: true,
    timeTaken: 7.029453277587891,
  },
  {
    question: "How do you remove duplicates from a list in Python?",
    correctAnswer:
      "You can use a set to remove duplicates from a list, or use list comprehension with a conditional statement to create a new list with unique elements.",
    revealed: false,
    userAnswer: "",
    similarityScore: 0,
    skipped: false,
    answered: true,
    timeTaken: 5.6512579917907715,
  },
  {
    question: "How do you create a shallow copy of a list in Python?",
    correctAnswer:
      "You can use the copy() method or list slicing ([:]) to create a shallow copy of a list in Python.",
    revealed: false,
    userAnswer: "",
    similarityScore: 0,
    skipped: true,
    answered: false,
    timeTaken: 9.958325386047363,
  },
];

const final = {
  user_id: 1,
  user_name: "Aman",
  interview_type: "default",
  technologies_selected: ["Python", "java"],
  level_selected: "beginner",
  individual_scores: {
    QA: {
      "Question 1": 10.0,
      "Question 2": 10.0,
      "Question 3": 10.0,
    },
  },
  aggregate_score: 100,
  questions_skipped: 3,
  time_taken_per_question: {
    "Question 1": 5.976121187210083,
    "Question 2": 6.667753458023071,
    "Question 3": 7.029453277587891,
    "Question 4": 5.6512579917907715,
    "Question 5": 9.958325386047363,
  },
  total_time_taken: 20,
  previous_interviews: null,
  course_suggestion: null,
  credits_left: null,
  credits_used: null,
  user_role: 2,
  interview_id: "INT123456",
};

const convertData = () => {
  let individual_scores = {
    QA: {},
  };
  let question_skipped = 0;
  let time_taken_per_question = {};
  let total_time_taken = 0;
  let aggregate_score = 0;
  data.forEach((item, index) => {
    let questionNumber = `Question ${index + 1}`;
    let score = item.similarityScore;
    individual_scores["QA"][questionNumber] = item.similarityScore;
    aggregate_score += score;

    if (!item.answered) {
      question_skipped += 1;
    }

    time_taken_per_question[questionNumber] = item.timeTaken;
    total_time_taken += item.timeTaken;
  });

  return {
    individual_scores,
    question_skipped,
    time_taken_per_question,
    total_time_taken,
    aggregate_score,
  };
};

console.log(convertData());
