use std::cmp::{Ordering, Reverse};
use std::collections::BinaryHeap;
use std::path::Path;

use crate::model::LargestFile;

/// Wrapper so files can live in a `BinaryHeap` ordered by size then path.
#[derive(Debug, Clone)]
struct Candidate {
    file: LargestFile,
}

impl PartialEq for Candidate {
    fn eq(&self, other: &Self) -> bool {
        self.file.size == other.file.size && self.file.path == other.file.path
    }
}

impl Eq for Candidate {}

impl Ord for Candidate {
    fn cmp(&self, other: &Self) -> Ordering {
        self.file
            .size
            .cmp(&other.file.size)
            .then_with(|| self.file.path.cmp(&other.file.path))
    }
}

impl PartialOrd for Candidate {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

/// Bounded collector: keeps only the `capacity` largest files seen so far.
#[derive(Debug)]
pub struct TopFiles {
    capacity: usize,
    heap: BinaryHeap<Reverse<Candidate>>,
}

impl TopFiles {
    pub fn new(capacity: usize) -> Self {
        Self {
            capacity,
            heap: BinaryHeap::with_capacity(capacity.min(1024)),
        }
    }

    pub fn push(&mut self, path: &Path, size: u64, modified_ms: Option<i64>) {
        if self.capacity == 0 {
            return;
        }
        let name = path
            .file_name()
            .map(|value| value.to_string_lossy().into_owned())
            .unwrap_or_default();
        let parent_dir = path
            .parent()
            .map(|value| value.to_string_lossy().into_owned())
            .unwrap_or_default();
        let extension = extension_of(&name);

        let candidate = Candidate {
            file: LargestFile {
                name,
                path: path.to_string_lossy().into_owned(),
                size,
                extension,
                parent_dir,
                modified_ms,
            },
        };

        if self.heap.len() < self.capacity {
            self.heap.push(Reverse(candidate));
            return;
        }

        // `Reverse` makes the heap root the smallest retained file.
        if let Some(Reverse(smallest)) = self.heap.peek() {
            if candidate > *smallest {
                self.heap.pop();
                self.heap.push(Reverse(candidate));
            }
        }
    }

    /// Files sorted largest first.
    pub fn into_sorted_vec(self) -> Vec<LargestFile> {
        let mut files: Vec<LargestFile> = self
            .heap
            .into_iter()
            .map(|Reverse(item)| item.file)
            .collect();
        files.sort_by(|a, b| b.size.cmp(&a.size).then_with(|| a.path.cmp(&b.path)));
        files
    }
}

fn extension_of(name: &str) -> String {
    match name.rfind('.') {
        Some(index) if index > 0 && index + 1 < name.len() => {
            name[index + 1..].to_ascii_lowercase()
        }
        _ => String::new(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    #[test]
    fn keeps_only_the_largest_files() {
        let mut top = TopFiles::new(3);
        for size in [10, 50, 20, 90, 5] {
            top.push(&PathBuf::from(format!("/tmp/file-{size}.bin")), size, None);
        }
        let files = top.into_sorted_vec();
        assert_eq!(files.len(), 3);
        assert_eq!(
            files.iter().map(|file| file.size).collect::<Vec<_>>(),
            vec![90, 50, 20]
        );
    }

    #[test]
    fn handles_zero_capacity() {
        let mut top = TopFiles::new(0);
        top.push(&PathBuf::from("/tmp/a.bin"), 1, None);
        assert!(top.into_sorted_vec().is_empty());
    }

    #[test]
    fn extracts_extensions() {
        assert_eq!(extension_of("archive.TAR.GZ"), "gz");
        assert_eq!(extension_of("README"), "");
        assert_eq!(extension_of(".gitignore"), "");
        assert_eq!(extension_of("trailing."), "");
    }
}
