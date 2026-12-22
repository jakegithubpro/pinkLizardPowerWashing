/* Before-and-after projects. Images live in images/projects/ as <id>-before-<width>.webp and <id>-after-<width>.webp
   at widths 320, 800 and 1430 (all 4:3). Leave out any detail you can't confirm and it won't be shown.
   service: an id from SERVICES in js/config.js. It sets the filter and what the estimate form preselects.
   single: true shows one photo with no slider; it needs only the <id>-after images and altAfter.
   Optional: town, surface, challenge, result, time, note */
const PROJECTS = [
  {
    id: 'vinyl-siding', service: 'house', title: 'Algae-stained vinyl siding',
    surface: 'Vinyl siding',
    challenge: 'Green and dark algae staining across the siding around and below the windows.',
    result: 'Clean, even-colored siding from board to board.',
    altBefore: 'Vinyl siding around a double window before cleaning, streaked with green and dark algae',
    altAfter: 'The same vinyl siding and double window after cleaning, with no visible staining'
  },
  {
    id: 'paver-patio', service: 'deck', title: 'Backyard paver patio',
    surface: 'Pavers',
    challenge: 'Moss, algae and years of grime covering the pavers.',
    result: 'Bright, even pavers, ready for the table and chairs again.',
    altBefore: 'Paver patio before cleaning, covered in moss, algae and dark grime',
    altAfter: 'Paver patio after cleaning, with bright, even pavers and the table and chairs set back out'
  },
  {
    id: 'window-cleaning', service: 'window', title: 'Second-story window cleaning', single: true,
    surface: 'Exterior windows',
    note: 'Our crew reaching second-story windows from the ground with extension poles.',
    altAfter: 'Two crew members cleaning second-story windows from the driveway with long extension poles'
  }
];
