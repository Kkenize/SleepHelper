
/*
  SleepWell @ BC
  Sleep Resources Data

  Each resource contains:
  - id: unique identifier
  - title: displayed resource name
  - type: audio or video
  - category: used for filtering
  - mood: used for filtering
  - goals: used for recommendations
  - seconds: fallback duration
  - image: resource thumbnail
  - file: actual media path

  The website will try to read the actual duration
  from each media file automatically.
*/

export const resources = [
  {
    id: "nature",
    title: "Calming Nature Sounds",
    type: "audio",
    category: "nature",
    mood: "Relaxing",
    goals: ["sounds", "wind-down"],
    seconds: 598,
    image: "images/nature.jpg",
    file: "media/nature.wav",
    description:
      "Enjoy peaceful nature ambience while relaxing, studying, or getting ready for bed."
  },

  {
    id: "relaxation",
    title: "Soft Evening Sky",
    type: "video",
    category: "meditation",
    mood: "Wind Down",
    goals: ["stress", "wind-down"],
    seconds: 12,
    image: "images/relaxation.jpg",
    file: "media/evening-sky.mp4",
    description:
      "Take a short visual break with a peaceful evening sky."
  },

  {
    id: "rain",
    title: "Rainy Night Ambience",
    type: "audio",
    category: "nature",
    mood: "Wind Down",
    goals: ["sounds", "wind-down"],
    seconds: 900,
    image: "images/nature.jpg",
    file: "media/rain.wav",
    description:
      "Listen to steady rainfall and gentle nighttime ambience to help create a calming environment."
  },

  {
    id: "quiet",
    title: "Quiet Night Soundscape",
    type: "audio",
    category: "playlist",
    mood: "Relaxing",
    goals: ["sounds", "wind-down"],
    seconds: 627,
    image: "images/music.jpg",
    file: "media/soft-tones.wav",
    description:
      "Gentle background sounds for reading, relaxing, or unwinding after a long day."
  },

  {
    id: "breathing",
    title: "Breathing Companion",
    type: "audio",
    category: "meditation",
    mood: "Stress Relief",
    goals: ["stress", "wind-down"],
    seconds: 627,
    image: "images/relaxation.jpg",
    file: "media/soft-tones.wav",
    description:
      "Soft background audio that can accompany comfortable breathing exercises. This recording does not contain spoken instructions."
  },

  {
    id: "playlist",
    title: "Nature Listening Mix",
    type: "audio",
    category: "playlist",
    mood: "Wind Down",
    goals: ["sounds", "wind-down"],
    seconds: 598,
    image: "images/music.jpg",
    file: "media/nature.wav",
    description:
      "A relaxing nature recording for your nighttime listening routine."
  }
];
