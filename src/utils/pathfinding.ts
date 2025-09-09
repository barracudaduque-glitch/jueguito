// Simple A* pathfinding implementation
interface Node {
  x: number;
  y: number;
  g: number; // Distance from start
  h: number; // Heuristic distance to goal
  f: number; // Total cost
  parent: Node | null;
}

export const findPath = (
  maze: number[][],
  startX: number,
  startY: number,
  goalX: number,
  goalY: number
): { x: number; y: number }[] => {
  const openSet: Node[] = [];
  const closedSet: Set<string> = new Set();
  
  const start: Node = {
    x: Math.floor(startX),
    y: Math.floor(startY),
    g: 0,
    h: heuristic(Math.floor(startX), Math.floor(startY), Math.floor(goalX), Math.floor(goalY)),
    f: 0,
    parent: null
  };
  start.f = start.g + start.h;
  
  openSet.push(start);
  
  const directions = [
    { x: 0, y: 1 },   // Down
    { x: 1, y: 0 },   // Right
    { x: 0, y: -1 },  // Up
    { x: -1, y: 0 }   // Left
  ];
  
  while (openSet.length > 0) {
    // Find node with lowest f cost
    let current = openSet[0];
    let currentIndex = 0;
    
    for (let i = 1; i < openSet.length; i++) {
      if (openSet[i].f < current.f) {
        current = openSet[i];
        currentIndex = i;
      }
    }
    
    // Remove current from open set
    openSet.splice(currentIndex, 1);
    closedSet.add(`${current.x},${current.y}`);
    
    // Check if we reached the goal
    if (Math.abs(current.x - Math.floor(goalX)) <= 1 && 
        Math.abs(current.y - Math.floor(goalY)) <= 1) {
      const path: { x: number; y: number }[] = [];
      let node: Node | null = current;
      
      while (node) {
        path.unshift({ x: node.x + 0.5, y: node.y + 0.5 });
        node = node.parent;
      }
      
      return path.slice(1); // Remove start position
    }
    
    // Check all neighbors
    for (const dir of directions) {
      const neighborX = current.x + dir.x;
      const neighborY = current.y + dir.y;
      
      // Check bounds
      if (neighborY < 0 || neighborY >= maze.length || 
          neighborX < 0 || neighborX >= maze[0].length) {
        continue;
      }
      
      // Check if walkable
      if (maze[neighborY][neighborX] === 1) {
        continue;
      }
      
      // Check if already processed
      if (closedSet.has(`${neighborX},${neighborY}`)) {
        continue;
      }
      
      const g = current.g + 1;
      const h = heuristic(neighborX, neighborY, Math.floor(goalX), Math.floor(goalY));
      const f = g + h;
      
      // Check if this path is better
      const existingNode = openSet.find(n => n.x === neighborX && n.y === neighborY);
      
      if (!existingNode) {
        openSet.push({
          x: neighborX,
          y: neighborY,
          g,
          h,
          f,
          parent: current
        });
      } else if (g < existingNode.g) {
        existingNode.g = g;
        existingNode.f = g + existingNode.h;
        existingNode.parent = current;
      }
    }
  }
  
  return []; // No path found
};

const heuristic = (x1: number, y1: number, x2: number, y2: number): number => {
  return Math.abs(x1 - x2) + Math.abs(y1 - y2);
};