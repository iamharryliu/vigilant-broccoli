use std::collections::HashMap;

pub fn two_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {
    let mut store: HashMap<i32, usize> = HashMap::new();
    for (i, &num) in nums.iter().enumerate() {
        if let Some(&index) = store.get(&num) {
            return vec![index as i32, i as i32];
        }
        store.insert(target - num, i);
    }
    vec![]
}
