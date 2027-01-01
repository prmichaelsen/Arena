# The joints of the arm, in the raw model's units: y towards the fingertips, z out of the back of the hand, the thumb at -x. Read off flat pictures of it;
# the z of each is the middle of the finger there. pack.py works out from them how much each point turns with each joint, solve.py how far each joint turns.
import numpy as np
SIZE = 0.155  # metres for one raw unit: the hand is then 15 cm from wrist to fingertip, as large beside a gun of 0.62 of its size as an armoured glove beside a real one
FINGERS = ['index', 'middle', 'ring', 'little', 'thumb']
JOINTS = {
  'index': [(-.08, .455, .005), (-.1, .61, -.007), (-.115, .76, -.065), (-.12, .885, -.11)],
  'middle': [(.04, .465, .015), (.045, .64, -.006), (.04, .81, -.063), (.045, .945, -.105)],
  'ring': [(.155, .455, .006), (.185, .61, -.028), (.2, .755, -.09), (.2, .875, -.135)],
  'little': [(.255, .41, -.016), (.285, .53, -.045), (.315, .64, -.088), (.32, .745, -.13)],
  'thumb': [(-.13, .08, -.07), (-.235, .24, -.087), (-.265, .365, -.107), (-.305, .505, -.115)],
}
NAIL = {**{f: (0, 0, 1) for f in FINGERS[:4]}, 'thumb': (-.9, -.25, .3)}  # which way the back of it faces; it bends away from there
WRIST = (.055, -.02, 0)
def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def axes(f):  # what each of its three joints turns about when it closes
    j = np.array(JOINTS[f]); d = [unit(j[k + 1] - j[k]) for k in range(3)]; return [unit(-np.cross(x, NAIL[f])) for x in d]
