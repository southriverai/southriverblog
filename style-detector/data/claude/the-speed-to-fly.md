# How fast should you fly?

Every cross-country pilot faces the same decision dozens of times a day. You've just left a thermal, the next one is somewhere ahead, and you have to choose how fast to go. Fly slowly and you arrive higher but later. Fly quickly and you save time but lose height, which you then have to climb back. Somewhere between the two is an optimum, and pilots have been trying to pin it down for about eighty years.

The classic answer comes from Paul MacCready, who worked it out for sailplanes in the late 1940s. His insight was that height and time are interchangeable, and the exchange rate is your climb rate. If the next thermal will give you four metres per second, then losing an extra hundred metres costs you only 25 seconds. If it will give you half a metre per second, the same hundred metres costs more than three minutes. Strong day, fly fast. Weak day, slow down.

Turning that into a formula takes only a little algebra. Your average speed depends on how fast you glide, how fast you sink while gliding, and how fast you climb afterwards. Since sink increases with speed, there is a point where flying any faster loses more in climbing than it gains in gliding. Take the derivative, set it to zero, and you have your speed to fly.

For sailplanes, this works beautifully. For paragliders, it runs into a problem: we don't have much speed to choose from. A sailplane can cruise at anything from 100 to 250 kilometres per hour. A paraglider goes from about 38 at trim to perhaps 55 with the speed bar fully pressed. When you put real numbers into MacCready's equation, the answer for most decent days is simply "as fast as the wing will go". The theory isn't wrong. It just doesn't leave us with an interesting decision.

There's a deeper issue as well. MacCready assumes that you will find the next thermal and that you know how strong it will be. Neither is true in practice. The real risk on a cross-country flight isn't arriving two minutes late. It's arriving on the ground.

That suggests a different question. Instead of asking how fast to glide, ask which thermals to take. When you're high, you can afford to be picky and skip anything that isn't excellent. When you're low, you take whatever you can get. Many pilots already think this way, dividing the sky into three bands: race at the top, be selective in the middle, survive at the bottom.

This is a rule we can test. I built a simple simulator in which a pilot flies for up to six hours through randomly spaced thermals of varying strength. At each one, the pilot has two options: stop and climb, or keep going. That's the whole game. It leaves out wind, terrain and clouds, so the absolute distances shouldn't be taken seriously. What matters is how the strategies compare with each other.

The results are encouraging for the traditional approach. A pilot who never stops lands after about ten kilometres. One who stops for everything covers roughly sixty. The three-zone rule improves on that by more than ten percent, mainly because it stops wasting time in weak lift when there's height to spare.

I then trained a small neural network on the same task, using reinforcement learning. It receives the flight so far and decides whether to climb. Its best flights are only slightly longer than those of a well-tuned three-zone pilot, but its typical flights are clearly better. The reason is consistency: it lands early far less often.

I find that result more interesting than a new distance record would have been. The network didn't discover a secret technique. It learned to be patient at the right moments, which is what experienced pilots have been telling the rest of us all along.

There are good reasons not to read too much into this. Real thermals aren't uniform columns placed at random. They have edges and cores, they drift with the wind, and they tend to form over particular bits of terrain. A pilot who can read a ridge or a cloud has information that my simulator doesn't model at all. The next step is to replace my invented thermals with ones measured from real flights, and see whether the conclusions survive.
