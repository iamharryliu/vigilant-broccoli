const DIRECTIONS: [(i32, i32); 4] = [(1, 0), (-1, 0), (0, 1), (0, -1)];

pub fn flood_fill(mut image: Vec<Vec<i32>>, sr: i32, sc: i32, color: i32) -> Vec<Vec<i32>> {
    let old_color = image[sr as usize][sc as usize];
    if old_color != color {
        dfs(&mut image, sr, sc, old_color, color);
    }
    image
}

fn dfs(image: &mut Vec<Vec<i32>>, r: i32, c: i32, old_color: i32, color: i32) {
    if r < 0 || r >= image.len() as i32 || c < 0 || c >= image[0].len() as i32 {
        return;
    }
    if image[r as usize][c as usize] != old_color {
        return;
    }
    image[r as usize][c as usize] = color;
    for (dr, dc) in DIRECTIONS {
        dfs(image, r + dr, c + dc, old_color, color);
    }
}
