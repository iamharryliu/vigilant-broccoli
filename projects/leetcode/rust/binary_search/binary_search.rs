pub fn search(nums: Vec<i32>, target: i32) -> i32 {
    let mut l: i32 = 0;
    let mut r: i32 = nums.len() as i32 - 1;
    while l <= r {
        let mid = l + (r - l) / 2;
        let value = nums[mid as usize];
        if value == target {
            return mid;
        }
        if value < target {
            l = mid + 1;
        } else {
            r = mid - 1;
        }
    }
    -1
}
