use std::collections::HashMap;

pub fn is_valid(s: String) -> bool {
    let close_to_open: HashMap<char, char> = HashMap::from([(')', '('), (']', '['), ('}', '{')]);
    let mut stack: Vec<char> = Vec::new();
    for c in s.chars() {
        match close_to_open.get(&c) {
            None => stack.push(c),
            Some(&open) => {
                if stack.pop() != Some(open) {
                    return false;
                }
            }
        }
    }
    stack.is_empty()
}
