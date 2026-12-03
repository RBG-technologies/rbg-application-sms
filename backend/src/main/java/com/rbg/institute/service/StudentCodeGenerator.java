package com.rbg.institute.service;

import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.BatchStudentSequence;
import com.rbg.institute.repository.BatchStudentSequenceRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class StudentCodeGenerator {

    private static final Logger log = LoggerFactory.getLogger(StudentCodeGenerator.class);
    private final BatchStudentSequenceRepository sequenceRepository;

    /**
     * Atomically generates the next sequential student code for the given batch.
     * Pattern: RBG + BatchNumber + 4-digit sequence (e.g. RBG760001, RBG760002).
     * Uses pessimistic write locking (SELECT ... FOR UPDATE) to ensure complete concurrency safety.
     *
     * @param batch The batch for which the student is enrolling.
     * @return Generated unique, sequential student code.
     */
    @Transactional
    public synchronized String generateStudentCode(Batch batch) {
        if (batch == null || batch.getBatchNumber() == null) {
            throw new IllegalArgumentException("Cannot generate student code for null batch or batch without number");
        }

        BatchStudentSequence sequenceRecord = sequenceRepository.findByBatchIdForUpdate(batch.getId())
                .orElseGet(() -> initSequenceForBatch(batch));

        int nextSequence = sequenceRecord.getCurrentSequence() + 1;
        sequenceRecord.setCurrentSequence(nextSequence);
        sequenceRepository.saveAndFlush(sequenceRecord);

        String generatedCode = String.format("RBG%d%04d", batch.getBatchNumber(), nextSequence);
        log.info("Generated student code: {} for batch: {} (Sequence: {})", generatedCode, batch.getBatchNumber(), nextSequence);

        return generatedCode;
    }

    private BatchStudentSequence initSequenceForBatch(Batch batch) {
        try {
            BatchStudentSequence newSeq = new BatchStudentSequence();
            newSeq.setBatch(batch);
            newSeq.setCurrentSequence(0);
            return sequenceRepository.saveAndFlush(newSeq);
        } catch (DataIntegrityViolationException e) {
            // Concurrent initialization race condition: another thread created the sequence concurrently
            return sequenceRepository.findByBatchIdForUpdate(batch.getId())
                    .orElseThrow(() -> new IllegalStateException("Failed to acquire sequence record for batch " + batch.getId()));
        }
    }
}
