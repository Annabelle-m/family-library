<?php

class Library
{
    // =========================
    // PROPERTIES
    // =========================

    private array $books = [];
    private array $readers = [];
    private array $loans = [];

    // =========================
    // BOOK MANAGEMENT
    // =========================

    public function addBook(Book $book): void
    {
        if ($this->findBookByIsbn($book->getIsbn()) !== null) {
            return;
        }

        $this->books[] = $book;
    }

    public function deleteBook(Book $book): void
    {
        if (!$book->isAvailable()) {
            return;
        }

        foreach ($this->books as $key => $currentBook) {
            if ($book === $currentBook) {
                unset($this->books[$key]);
                return;
            }
        }
    }

    // =========================
    // READER MANAGEMENT
    // =========================

    public function addReader(Reader $reader): void
    {
        if ($this->findReaderById($reader->getId()) !== null) {
            return;
        }

        $this->readers[] = $reader;
    }

    public function deleteReader(Reader $reader): void
    {
        foreach ($this->loans as $loan) {
            if ($reader === $loan->getReader()) {
                return;
            }
        }

        foreach ($this->readers as $key => $currentReader) {
            if ($reader === $currentReader) {
                unset($this->readers[$key]);
                return;
            }
        }
    }

    // =========================
    // LOAN MANAGEMENT
    // =========================

    public function loanBook(Book $book, Reader $reader): ?Loan
    {
        if (!$book->isAvailable()) {
            return null;
        }

        $book->borrow();

        $loan = new Loan($book, $reader);

        $this->loans[] = $loan;

        return $loan;
    }

    public function returnBook(Book $book): bool
    {
        foreach ($this->loans as $key => $loan) {
            if ($book === $loan->getBook()) {
                $book->returnBook();
                unset($this->loans[$key]);
                return true;
            }
        }

        return false;
    }

    // Recharge un emprunt déjà enregistré en base
    public function restoreLoan(Loan $loan): void
    {
        $loan->getBook()->borrow();
        $this->loans[] = $loan;
    }

    // =========================
    // BOOK SEARCH
    // =========================

    public function findBookById(string $id): ?Book
    {
        foreach ($this->books as $book) {
            if ($id === $book->getId()) {
                return $book;
            }
        }

        return null;
    }

    public function findBookByTitle(string $title): ?Book
    {
        foreach ($this->books as $book) {
            if ($title === $book->getTitle()) {
                return $book;
            }
        }

        return null;
    }

    public function findBookByAuthor(string $author): ?Book
    {
        foreach ($this->books as $book) {
            if ($author === $book->getAuthor()) {
                return $book;
            }
        }

        return null;
    }

    public function findBookByIsbn(string $isbn): ?Book
    {
        foreach ($this->books as $book) {
            if ($isbn === $book->getIsbn()) {
                return $book;
            }
        }

        return null;
    }

    // =========================
    // READER SEARCH
    // =========================

    public function findReaderById(string $id): ?Reader
    {
        foreach ($this->readers as $reader) {
            if ($id === $reader->getId()) {
                return $reader;
            }
        }

        return null;
    }

    public function findReaderByLastName(string $lastName): ?Reader
    {
        foreach ($this->readers as $reader) {
            if ($lastName === $reader->getLastName()) {
                return $reader;
            }
        }

        return null;
    }

    public function findReaderByFirstName(string $firstName): ?Reader
    {
        foreach ($this->readers as $reader) {
            if ($firstName === $reader->getFirstName()) {
                return $reader;
            }
        }

        return null;
    }

    public function findReaderByColor(string $color): ?Reader
    {
        foreach ($this->readers as $reader) {
            if ($color === $reader->getColor()) {
                return $reader;
            }
        }

        return null;
    }

    // =========================
    // COUNTERS
    // =========================

    public function countBooks(): int
    {
        return count($this->books);
    }

    public function countReaders(): int
    {
        return count($this->readers);
    }

    public function countLoans(): int
    {
        return count($this->loans);
    }

    public function countAvailableBooks(): int
    {
        $counter = 0;

        foreach ($this->books as $book) {
            if ($book->isAvailable()) {
                $counter++;
            }
        }

        return $counter;
    }

    public function countBorrowedBooks(): int
    {
        $counter = 0;

        foreach ($this->books as $book) {
            if (!$book->isAvailable()) {
                $counter++;
            }
        }

        return $counter;
    }
}
