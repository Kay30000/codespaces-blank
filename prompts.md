## Prompt 1
Here is my game idea for a game inspired by charity: water’s mission of providing clean water for all [When the game starts:
- Place the player at the bottom center of the screen.
- Show left and right arrow hints beside the player.
- Show water droplet count and timer at the top.
- Show score at the bottom.
- Start a 60-second timer.
- Begin spawning clean and polluted droplets from the top.

Player movement:
- The player moves left with the Left Arrow key.
- The player moves right with the Right Arrow key.
- While a movement key is held, the timer pauses.
- The player cannot move beyond the screen edges.

Droplet logic:
- Clean droplets fall from the top.
- Polluted droplets also fall from the top.
- If the player catches a clean droplet:
  - Increase stored water by 1.
  - Remove the droplet.
  - Play a droplet sound.
- If the player catches a polluted droplet:
  - Decrease stored water by 2.
  - Remove the droplet.
  - Play a hissing sound.
- Stored water cannot go below 0.

Pump/score logic:
- If the player reaches the far left or far right side of the screen:
  - Transfer stored water into the score.
  - Reset stored water to 0.
  - Play a water-moving sound.

Win/lose logic:
- The game ends when the timer reaches 0.
- If the score is 20 or higher:
  - Show “You Win!”
  - Display the final score.
- If the score is below 20:
  - Show “You Lost”
  - Show “Score Needed: 20”
  - Show “Restart?”

Restart logic:
- If the player chooses restart:
  - Reset timer to 60 seconds.
  - Reset score to 0.
  - Reset stored water to 0.
  - Move player back to bottom center.
  - Clear all droplets.
  - Start the game loop again. ] 

My current skill level is [beginner]. I have 2 weeks to complete this project. Examine the game logic I am planning, and make a list of JavaScript, CSS and HTML skills I will need to utilize to build this. Point out any trickier elements in my plan that might require advanced skills. 

## Prompt 2
Build the HTML, CSS, and JavaScript

## Prompt 3
Change the formatting to fit dynamically when the view is enlarged or minimized in a browser or mobile device

## Prompt 4
Implement a pause feature via the 'P' on the keyboard