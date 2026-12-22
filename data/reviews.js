/* Google reviews shown on the site.
   PRIVACY: first names only. No last names, initials, usernames, photos or addresses, not even in comments.
   Copy review text exactly as written. If the first name is unclear use 'Google Reviewer'. */
const GOOGLE = {
  rating: '5.0',             // checked against the public Google listing 2026-12-22
  count: 14,
  url: 'https://www.google.com/maps?cid=11398832110095951408'
};

const REVIEWS = [
  {
    name: 'Ryan', stars: 5, date: 'Fall 2026',
    text: 'The owner came out and did an amazing job pressure washing the exterior of my house along with the windows. Definitely interested in booking again soon, highly recommend!!👍'
  },
  {
    name: 'Gregory', stars: 5, date: 'Summer 2026',
    text: 'Jake did an awesome job power washing our house. He also did the Patio and the front walkway. He was very polite and cleaned up after himself and charged a very fair price. Would recommend him!'
  },
  {
    name: 'Prita', stars: 5, date: 'Summer 2026',
    text: 'Excellent service! They were extremely prompt, responsive to all my questions, arrived right on time, and did a very thorough job. The results were fantastic, and I would definitely recommend them!'
  },
  {
    name: 'Google Reviewer', stars: 5, date: 'Summer 2026',
    text: 'Great job! Looks brand new! Very impressed.'
  }
];
