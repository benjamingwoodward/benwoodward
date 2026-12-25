// The scenic view of every place: what the camera shows while the car stands on its ring. Composed by hand, one by one, like the shots of a film.
//
// at: where the camera is once its slow move has ended, look: what it looks at, both in meters on the island, y up and z south.
// lens: so many degrees the largest square in the free part of the picture sees. Whatever counts lies within that square, so it is there in every window.
// arc, push: the slow move. It begins so many degrees farther around `look`, and so many meters farther away.
// via: a point that the camera passes on its way from behind the car, where the straight way would lead through something.
// tall: what is different where the free part is upright, as on a phone.
export const VISTAS = {
  // from the meadow across the road, as low as a child: the car in profile, the giant sheet right behind it, the hill of today above
  child: { at: [50.4, 4.8, 50.6], look: [43.6, 5.8, 35.3], lens: 52, arc: 3.5, push: 1.2,
    tall: { at: [47.35, 6, 55.4], look: [42.8, 5.7, 35.7], lens: 35, arc: -5, push: 0.5 } },      // farther right the needles of a pine come into the picture
  // from the beach: the whole workshop with its robot at work, both signs free, the car in front of the lupins
  shed: { at: [75, 6.5, 14], look: [52.7, 4.2, 0.5], lens: 32, arc: 6, push: 2,
    tall: { at: [80, 8, 16], look: [52.4, 4.1, 1.1], lens: 26 } },
  // from the grass before the yard, low: the gable with its awning, the slide into the mountain of parcels, the labels that run from the printer to the mailbox, the car behind the parcels on the road. The flagpole of the workshop (51.2, -11) stands 1.3 m beside the camera and is never in the picture
  shop: { at: [49.9, 5, -11.1], look: [47, 7, -21.6], lens: 56, arc: -2.5, push: 0.4, via: [56.6, 7.6, -21.8],
    tall: { at: [48, 6, -12.8], look: [46.1, 6, -20.7], lens: 71, arc: 4, push: 0.5 } },
  // from far down the road, low: 15, 19 and 22 in one row that climbs into the evening sky, the hut with its smoke above them, the car on its ring beside the tents
  hack: { at: [37.6, 6.6, -42.6], look: [14.6, 9.7, -38.1], lens: 46, arc: 5, push: 0.8, via: [29.5, 8.6, -45.6],
    tall: { at: [36.8, 7.6, -42.4], look: [13.2, 9.7, -39.6], lens: 50, arc: 3, push: 0.5 } },
  // from over the bridge: the river with the lights of the town on it leads to the red houses and the church. Without a mirror picture, so that the lamps lie on the water as golden strokes
  finland: { at: [-66, 16.5, 25.5], look: [-44.6, 7, -7.3], lens: 58, arc: -10, push: 2, mirror: false },
  // over the roofs of the town: the street with its lanterns runs to the finish, the car under the arch, church and bell tower beside it, the northern lights above
  run: { at: [-28.6, 14.6, 15.5], look: [-22, 16.1, -15.3], lens: 41, arc: -5, push: 3, via: [-24.5, 17.5, -1] },
  // over the cliff beside the big tent: the glass house, its columns and the warm pool, the deck with the chairs, and the stream that falls from under the footbridge, the car behind it on the road, the lighthouse above. So far out that the workshop behind the hill counts as far away (more than 49.5 m), which saves 55 calls. On the phone farther south, so that the roof of the big tent stays out of the picture
  pure: { at: [-8, 13.8, -35.8], look: [4.9, 12.6, -26], lens: 54, arc: 6, push: 1.2, via: [-5.2, 14.8, -27.5], mirror: false,
    tall: { at: [-7.5, 14, -33.4], look: [5.4, 12.3, -24.9], lens: 58, arc: 2.5, push: 0.8 } },
  // from over the slope beside the bend: the whole house with its horns, the big letters and the three numbers, the moon that comes to the roof, the car on the road beside it
  redo: { at: [27.4, 15.6, -10], look: [23.2, 17.2, 9.2], lens: 45, arc: 5, push: 1.5 },
  // the last picture of the drive, from over the railing: the sun comes up on the left, the car has arrived, and behind it stands the storefront with its lights on and the number on its roof
  top: { at: [-19.3, 18.5, 5], look: [2.3, 18.3, -2.9], lens: 44, arc: -4, push: 2,
    tall: { at: [-20.4, 20.2, 2.4], look: [0, 17.8, -0.6], lens: 36, arc: -4, push: 1.5 } },         // farther north a spruce stands before the car
};
